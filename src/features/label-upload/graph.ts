import { StateGraph, Annotation } from "@langchain/langgraph/web";
import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";
import type { GraphState, TrelloCard, ExtractedCardData } from "./types";
import * as XLSX from "xlsx";

// Graph state schema
const StateAnnotation = Annotation.Root({
  cards: Annotation<TrelloCard[]>({ default: () => [], reducer: (_, b) => b }),
  extractedData: Annotation<ExtractedCardData[]>({ default: () => [], reducer: (_, b) => b }),
  error: Annotation<string | undefined>({ default: () => undefined, reducer: (_, b) => b }),
  listIds: Annotation<string[]>({ default: () => [], reducer: (_, b) => b }),
  userQuery: Annotation<string | undefined>({ default: () => undefined, reducer: (_, b) => b }),
  selectedByLLM: Annotation<string[]>({ default: () => [], reducer: (_, b) => b }),
});

// LLM schema for extraction
const extractionSchema = z.object({
  Jméno: z.string().describe("Jméno zákazníka (bez příjmení)"),
  Příjmení: z.string().describe("Příjmení zákazníka"),
  Rozměr: z.string().describe("Rozměr, např. 30x40x3 nebo 40x30x3"),
  Telefon: z.string().describe("Telefonní číslo bez předvolby"),
  mail: z.string().describe("E-mailová adresa"),
  Váha: z.string().describe("Vždy '1'"),
  ulice: z.string().describe("Ulice a číslo popisné, nebo 'x' pokud není"),
  PSC: z.string().describe("PSČ dohromady, nebo 'x' pokud není"),
  Dopravce: z.string().describe("zasilkovna nebo wedo, výchozí wedo"),
  "výdejní místo": z.string().describe("ID výdejního místa, nebo '1' pokud není"),
  Firma: z.string().describe("Název firmy, pokud je v textu"),
  City: z.string().describe("Město, nebo 'x' pokud není"),
  Country: z.string().describe("Stát: CZ nebo SK, výchozí CZ"),
  "Pick up location": z.string().describe("Pokud je dopravce Packeta, '2990', jinak prázdné"),
  Dobírka: z.string().describe("Částka dobírky pokud je v textu, jinak prázdné"),
});

// Tool schema for LLM to select lists
const listSelectionSchema = z.object({
  selectedListNames: z.array(z.string()).describe("Jména seznamů k zpracování (AY, BI, BL, MP, PO, IP, MNZ, PL)"),
  reasoning: z.string().describe("Důvod, proč byly tyto seznamy vybrány"),
});

const llm = new ChatOpenAI({
  model: "openai/gpt-4o-mini",
  apiKey: import.meta.env.VITE_OPENROUTER_API_KEY,
  configuration: {
    baseURL: "https://openrouter.ai/api/v1",
  },
}).withStructuredOutput(extractionSchema);

// LLM Router for user query processing
const llmRouter = new ChatOpenAI({
  model: "openai/gpt-4o-mini",
  apiKey: import.meta.env.VITE_OPENROUTER_API_KEY,
  configuration: {
    baseURL: "https://openrouter.ai/api/v1",
  },
}).withStructuredOutput(listSelectionSchema);

// Global variable for LangSmith parent run ID
let currentParentRunId: string | undefined;

// Global variable to store XLS file path for next node
let xlsFilePath: string | undefined;

// Custom field IDs for IP/MP boxes
const CUSTOM_FIELD_IDS = {
  IP: {
    addressField: "688a727584f7da79260db983",
    mailField: "6824bfc556e151a026f0f358",
  },
  MP: {
    addressField: "68d00c5f553735bd94426a6b",
    mailField: "68849f6a84d50d5d897ab7cc",
  },
};

// List IDs for IP and MP
const IP_LIST_ID = "6824b3b42e7102b464595a78";
const MP_LIST_ID = "665e2edc09700ac2c42b9381";

// Node 1.5: Fetch custom field values for IP and MP cards
async function fetchCustomFields(state: typeof StateAnnotation.State) {
  const startTime = new Date();
  const apiKey = import.meta.env.VITE_TRELLO_API_KEY;
  const token = import.meta.env.VITE_TRELLO_TOKEN;

  try {
    // Fetch custom field data for IP and MP cards
    const updatedCards = await Promise.all(
      state.cards.map(async (card) => {
        const listId = card.idList;

        // Only process if card is from IP or MP list
        if (listId !== IP_LIST_ID && listId !== MP_LIST_ID) {
          return card;
        }

        try {
          // Fetch custom field items for this card
          const url = `https://api.trello.com/1/cards/${card.id}/customFieldItems?key=${apiKey}&token=${token}`;
          const response = await fetch(url);

          if (!response.ok) {
            console.warn(`⚠️ Chyba při načítání custom fields pro kartu ${card.id}`);
            return card;
          }

          const customFieldItems: Array<{ idCustomField: string; value?: { text: string } }> =
            await response.json();

          // Determine which list this card is from and use appropriate field IDs
          const fieldIds = listId === IP_LIST_ID ? CUSTOM_FIELD_IDS.IP : CUSTOM_FIELD_IDS.MP;

          // Extract address and mail from custom fields
          const addressField = customFieldItems.find(
            (item) => item.idCustomField === fieldIds.addressField
          );

          const mailField = customFieldItems.find(
            (item) => item.idCustomField === fieldIds.mailField
          );

          return {
            ...card,
            customFieldData: {
              addressText: addressField?.value?.text || undefined,
              mail: mailField?.value?.text || undefined,
            },
          } as TrelloCard & { customFieldData: any };
        } catch (error) {
          console.error(`Chyba při zpracování custom fields pro kartu ${card.id}:`, error);
          return card;
        }
      })
    );

    console.log("✅ fetchCustomFields:", updatedCards.map((c) => ({ id: c.id, name: c.name })));

    if (currentParentRunId) {
      await logNodeToLangSmith(
        currentParentRunId,
        "fetchCustomFields",
        {},
        updatedCards.map((c) => ({ id: c.id, customFieldData: c.customFieldData })),
        startTime
      );
    }

    return { cards: updatedCards };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Neznámá chyba";
    console.error("Chyba při fetchování custom fields:", errorMessage);
    return { error: `Chyba při načítání custom fields: ${errorMessage}` };
  }
}

// Helper function to normalize and clean dimensions
function normalizeDimensions(rozmer: string): string {
  if (!rozmer || rozmer === "x" || rozmer === "N/A") {
    return "N/A";
  }
  // Replace × with x and remove spaces
  return rozmer.replace(/\s+/g, "").replace(/×/g, "x").toLowerCase();
}

// Helper function to calculate weight based on dimensions
function calculateWeight(rozmer: string): string {
  if (!rozmer || rozmer === "N/A" || rozmer === "x") {
    return "1";
  }
  
  // Parse dimensions like "110x60"
  const parts = rozmer.split("x").map((p) => {
    const num = parseInt(p, 10);
    return isNaN(num) ? 0 : num;
  });

  if (parts.length < 2) return "1";

  const [width, height] = parts;
  
  // If either dimension > 100 or the other > 50, weight is 2
  if ((width > 100 && height > 50) || (height > 100 && width > 50)) {
    return "2";
  }
  
  return "1";
}

// Mapping of list names to IDs
const listMapping: Record<string, string> = {
  "AY": "6904c690f7071bf51e8383ee",
  "BI": "68cc0703e885fb6b988e4338",
  "BL": "6854233715170d2fbb6b53fd",
  "MP": "665e2edc09700ac2c42b9381",
  "PO": "67d302023369a7a9fa0dffb9",
  "IP": "6824b3b42e7102b464595a78",
  "MNZ": "67e3cbd6c331e115c969cb14",
  "PL": "6731ba73ff2437507a6bd0f0",
};

// Node 0: Process user query with LLM
async function processUserQuery(state: typeof StateAnnotation.State) {
  if (!state.userQuery) {
    return { selectedByLLM: state.listIds };
  }

  const startTime = new Date();

  try {
    const prompt = `
Uživatel dal tento příkaz: "${state.userQuery}"

Dostupné Trello seznamy: AY, BI, BL, MP, PO, IP, MNZ, PL

Rozhodněte, které seznamy by měly být zpracovány na základě příkazu.

Příklady:
- "vygeneruj BI štítek" → vybrat "BI"
- "zpracuj BI a AY" → vybrat "BI", "AY"
- "vygeneruj všechny" → vybrat všechny (AY, BI, BL, MP, PO, IP, MNZ, PL)
- "update BI listy" → vybrat "BI"
- "co je v AI seznamu" → vybrat "AI"

Vraťte seznam jmen seznamů k zpracování.
    `;

    const response = await llmRouter.invoke(prompt);
    
    // Mapuj jména na IDs
    const selectedIds = response.selectedListNames
      .map(name => listMapping[name as keyof typeof listMapping])
      .filter(Boolean);

    console.log("✅ processUserQuery:", response.selectedListNames, "→", selectedIds, `(${response.reasoning})`);

    if (currentParentRunId) {
      await logNodeToLangSmith(
        currentParentRunId,
        "processUserQuery",
        { userQuery: state.userQuery },
        { selectedListNames: response.selectedListNames, reasoning: response.reasoning },
        startTime
      );
    }

    return { selectedByLLM: selectedIds };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Neznámá chyba";
    console.error("❌ processUserQuery error:", errorMessage);
    return { selectedByLLM: state.listIds };
  }
}

async function fetchTrelloCards(state: typeof StateAnnotation.State) {
  const startTime = new Date();
  const apiKey = import.meta.env.VITE_TRELLO_API_KEY;
  const token = import.meta.env.VITE_TRELLO_TOKEN;

  // Use selectedByLLM if available, otherwise use listIds, otherwise use default
  const idsToFetch = state.selectedByLLM.length > 0
    ? state.selectedByLLM
    : (state.listIds && state.listIds.length > 0 
      ? state.listIds 
      : [import.meta.env.VITE_TRELLO_LIST_ID]);

  try {
    const allCards: TrelloCard[] = [];

    // Fetch cards from each list
    for (const listId of idsToFetch) {
      const url = `https://api.trello.com/1/lists/${listId}/cards?key=${apiKey}&token=${token}&fields=id,name,desc,dateLastActivity,idList`;
      const response = await fetch(url);
      if (!response.ok) {
        console.warn(`⚠️ Chyba při načítání seznamu ${listId}: ${response.status}`);
        continue;
      }
      const cards: TrelloCard[] = await response.json();
      allCards.push(...cards);
    }

    console.log("✅ fetchTrelloCards:", allCards.map(c => ({ id: c.id, name: c.name })));
    
    // Log to LangSmith
    if (currentParentRunId) {
      await logNodeToLangSmith(
        currentParentRunId,
        "fetchTrelloCards",
        { listIds: idsToFetch },
        allCards.map(c => ({ id: c.id, name: c.name })),
        startTime
      );
    }
    
    return { cards: allCards };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Neznámá chyba";
    return { error: `Chyba při načítání Trello karet: ${errorMessage}` };
  }
}

// Node 2: Extract data from all cards in parallel
async function extractCardData(state: typeof StateAnnotation.State) {
  if (!state.cards.length) return { extractedData: [] };

  const startTime = new Date();
  
  const results = await Promise.all(
    state.cards.map(async (card) => {
      // Check if card has custom field data (IP or MP)
      const hasCustomFields = !!card.customFieldData?.addressText;

      let extracted;

      if (hasCustomFields) {
        // For IP/MP: combine address from custom fields + description for size extraction
        const addressText = card.customFieldData?.addressText || "";
        const combinedText = `Adresa:\n${addressText}\n\nPopis karty:\n${card.desc}`;
        
        extracted = await llm.invoke(
          `Extrahuj informace z následujícího textu:\n\n${combinedText}`
        );

        // Override mail if available from custom fields
        if (card.customFieldData?.mail) {
          extracted.mail = card.customFieldData.mail;
        }
      } else {
        // For other lists: use description parsing
        extracted = await llm.invoke(
          `Extrahuj informace z následujícího textu Trello karty:\n\n${card.desc}`
        );
      }

      // Normalize dimensions and calculate weight based on extracted Rozměr
      const normalizedRozmer = normalizeDimensions(extracted.Rozměr);
      const calculatedWeight = calculateWeight(normalizedRozmer);
      
      return {
        cardId: card.id,
        cardName: card.name,
        ...extracted,
        Rozměr: normalizedRozmer,
        Váha: calculatedWeight,
      } as ExtractedCardData;
    })
  );

  console.log("✅ extractCardData:", results);

  // Log to LangSmith
  if (currentParentRunId) {
    await logNodeToLangSmith(
      currentParentRunId,
      "extractCardData",
      {},
      results,
      startTime
    );
  }
  
  return { extractedData: results };
}

// Node 3: Transform extracted data to table format
async function transformToTableFormat(state: typeof StateAnnotation.State) {
  if (!state.extractedData.length) {
    return { error: undefined };
  }

  const startTime = new Date();

  try {
    const tableData = state.extractedData.map((record) => ({
      reference: record.cardName.replace(/\s+/g, ""),
      to_company: record.Firma || "",
      to_firstname: record.Jméno || "",
      to_surname: record.Příjmení || "",
      to_street: record.ulice || "",
      to_zip: record.PSC || "",
      to_city: record.City || "",
      to_country: record.Country || "CZ",
      to_email: record.mail || "",
      to_phone: record.Telefon || "",
      packages: `${record.Váha}[${record.Rozměr}x3]`,
      carrier: record.Dopravce || "wedo",
      ins: "",
      ins_currency: "",
      from_company: "",
      from_firstname: "",
      from_surname: "",
      from_street: "",
      from_zip: "",
      from_city: "",
      from_country: "",
      from_email: "",
      from_phone: "",
      cod: record.Dobírka || "",
      cod_currency: "",
      cod_variable: "",
      pickup_branch_location_id: record["Pick up location"] || "",
      delivery_branch_location_id: "",
      from_address_id: "929208",
    }));
    
    // Uložit do localStorage
    if (typeof window !== "undefined" && window.localStorage) {
      localStorage.setItem(
        `table-format-${new Date().toISOString()}`,
        JSON.stringify(tableData, null, 2)
      );
    }

    console.log("✅ transformToTableFormat:", tableData);

    // Log to LangSmith
    if (currentParentRunId) {
      await logNodeToLangSmith(
        currentParentRunId,
        "transformToTableFormat",
        {},
        tableData,
        startTime
      );
    }

    return { error: undefined };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Neznámá chyba";
    return { error: `Chyba při transformaci dat: ${errorMessage}` };
  }
}

// Node 4: Save extracted data to JSON file
async function saveExtractedData(state: typeof StateAnnotation.State) {
  if (!state.extractedData.length) {
    return { error: undefined };
  }

  const startTime = new Date();

  try {
    const timestamp = new Date().toISOString().replace(/:/g, "-");
    const filename = `extracted-data-${timestamp}.json`;
    
    const jsonData = {
      exportDate: new Date().toISOString(),
      totalRecords: state.extractedData.length,
      records: state.extractedData.map((record) => ({
        trelloCardId: record.cardId,
        trelloCardName: record.cardName,
        extractedData: {
          Jméno: record.Jméno,
          Příjmení: record.Příjmení,
          Firma: record.Firma || "",
          ulice: record.ulice || "",
          PSC: record.PSC || "",
          City: record.City || "",
          Country: record.Country || "CZ",
          mail: record.mail,
          Telefon: record.Telefon || "",
          Rozměr: record.Rozměr,
          Váha: record.Váha || "1",
          Dopravce: record.Dopravce || "wedo",
          "Pick up location": record["Pick up location"] || "",
          "výdejní místo": record["výdejní místo"] || "1",
          Dobírka: record.Dobírka || "",
        },
      })),
    };

    // Uložení do localStorage
    if (typeof window !== "undefined" && window.localStorage) {
      localStorage.setItem(filename, JSON.stringify(jsonData, null, 2));
    }

    console.log("✅ saveExtractedData:", jsonData);

    // Log to LangSmith
    if (currentParentRunId) {
      await logNodeToLangSmith(
        currentParentRunId,
        "saveExtractedData",
        {},
        jsonData,
        startTime
      );
    }
    
    return { error: undefined };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Neznámá chyba";
    return { error: `Chyba při ukládání dat: ${errorMessage}` };
  }
}

// Node 5: Create XLS file from table format
async function createXlsFile(state: typeof StateAnnotation.State) {
  if (!state.extractedData.length) {
    return { error: "Žádná data k exportu" };
  }

  const startTime = new Date();

  try {
    const tableData = state.extractedData.map((record) => ({
      reference: record.cardName.replace(/\s+/g, ""),
      to_company: record.Firma || "",
      to_firstname: record.Jméno || "",
      to_surname: record.Příjmení || "",
      to_street: record.ulice || "",
      to_zip: record.PSC || "",
      to_city: record.City || "",
      to_country: record.Country || "CZ",
      to_email: record.mail || "",
      to_phone: record.Telefon || "",
      packages: `${record.Váha}[${record.Rozměr}x3]`,
      carrier: record.Dopravce || "wedo",
      ins: "",
      ins_currency: "",
      from_company: "",
      from_firstname: "",
      from_surname: "",
      from_street: "",
      from_zip: "",
      from_city: "",
      from_country: "",
      from_email: "",
      from_phone: "",
      cod: record.Dobírka || "",
      cod_currency: "",
      cod_variable: "",
      pickup_branch_location_id: record["Pick up location"] || "",
      delivery_branch_location_id: "",
      from_address_id: "929208",
    }));

    // Vytvoř workbook a worksheet
    const worksheet = XLSX.utils.json_to_sheet(tableData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Zásilky");

    // Generuj soubor
    const timestamp = new Date().toISOString().replace(/:/g, "-").split(".")[0];
    const filename = `zasilky-${timestamp}.xlsx`;
    
    // Ulož do localStorage jako Base64 pro přenesení do dalšího nodu
    const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const blob = new Blob([excelBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const reader = new FileReader();
    
    await new Promise<void>((resolve) => {
      reader.onloadend = () => {
        const base64 = reader.result as string;
        if (typeof window !== "undefined" && window.localStorage) {
          localStorage.setItem(`xls-file-${timestamp}`, base64);
          localStorage.setItem(`xls-filename-${timestamp}`, filename);
        }
        xlsFilePath = `xls-file-${timestamp}`;
        resolve();
      };
      reader.readAsDataURL(blob);
    });

    console.log("✅ createXlsFile:", filename);

    // Log to LangSmith
    if (currentParentRunId) {
      await logNodeToLangSmith(
        currentParentRunId,
        "createXlsFile",
        {},
        { filename, recordsCount: tableData.length },
        startTime
      );
    }

    return { error: undefined };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Neznámá chyba";
    return { error: `Chyba při vytváření XLS: ${errorMessage}` };
  }
}

// Node 6: Prepare XLS file for download
async function uploadToZaslat() {
  const startTime = new Date();

  try {
    if (!xlsFilePath) {
      return { error: "XLS soubor nebyl vytvořen" };
    }

    // Zretrievuj soubor z localStorage
    if (typeof window === "undefined" || !window.localStorage) {
      return { error: "localStorage není dostupný" };
    }

    const base64File = localStorage.getItem(xlsFilePath);
    const filename = localStorage.getItem(`xls-filename-${xlsFilePath.replace("xls-file-", "")}`);

    if (!base64File || !filename) {
      return { error: "Soubor nebyl nalezen v localStorage" };
    }

    console.log("📥 Připravuji soubor ke stažení...");
    console.log(`📎 Soubor: ${filename}`);
    
    // Vytvoř blob a trigger download
    const binaryString = atob(base64File.split(",")[1]);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    const blob = new Blob([bytes], { 
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" 
    });
    
    // Vytvoř download link
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    
    // Trigger download
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    
    console.log("✅ Soubor ke stažení připraven!");

    // Vyčisti localStorage
    localStorage.removeItem(xlsFilePath);
    localStorage.removeItem(`xls-filename-${xlsFilePath.replace("xls-file-", "")}`);
    xlsFilePath = undefined;

    const result = {
      success: true,
      message: "Soubor byl stažen na tvůj počítač",
      filename: filename,
      timestamp: new Date().toISOString(),
    };

    // Log to LangSmith
    if (currentParentRunId) {
      await logNodeToLangSmith(
        currentParentRunId,
        "uploadToZaslat",
        { filename },
        result,
        startTime
      );
    }

    return { error: undefined };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Neznámá chyba";
    console.error("❌ uploadToZaslat error:", errorMessage);
    return { error: `Chyba při přípravě souboru: ${errorMessage}` };
  }
}

// Build graph
const graph = new StateGraph(StateAnnotation)
  .addNode("processUserQuery", processUserQuery)
  .addNode("fetchTrelloCards", fetchTrelloCards)
  .addNode("fetchCustomFields", fetchCustomFields)
  .addNode("extractCardData", extractCardData)
  .addNode("transformToTableFormat", transformToTableFormat)
  .addNode("saveExtractedData", saveExtractedData)
  .addNode("createXlsFile", createXlsFile)
  .addNode("uploadToZaslat", uploadToZaslat)
  .addEdge("__start__", "processUserQuery")
  .addEdge("processUserQuery", "fetchTrelloCards")
  .addEdge("fetchTrelloCards", "fetchCustomFields")
  .addEdge("fetchCustomFields", "extractCardData")
  .addEdge("extractCardData", "transformToTableFormat")
  .addEdge("transformToTableFormat", "saveExtractedData")
  .addEdge("saveExtractedData", "createXlsFile")
  .addEdge("createXlsFile", "uploadToZaslat")
  .addEdge("uploadToZaslat", "__end__")
  .compile();

async function logNodeToLangSmith(
  parentRunId: string,
  nodeName: string,
  inputs: unknown,
  outputs: unknown,
  startTime: Date
) {
  const apiKey = import.meta.env.VITE_LANGSMITH_API_KEY;
  const endpoint = import.meta.env.VITE_LANGSMITH_ENDPOINT;
  const project = import.meta.env.VITE_LANGSMITH_PROJECT;
  
  if (!apiKey || !endpoint) return;

  const runId = crypto.randomUUID();
  const endTime = new Date();
  
  const payload = {
    id: runId,
    name: nodeName,
    run_type: "tool",
    parent_run_id: parentRunId,
    inputs: { input: inputs },
    outputs: { output: outputs },
    start_time: startTime.toISOString(),
    end_time: endTime.toISOString(),
    session_name: project,
  };

  try {
    const response = await fetch(`${endpoint}/api/v1/runs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
      body: JSON.stringify(payload),
    });
    
    if (response.ok) {
      console.log(`✅ ${nodeName}`, outputs);
    }
  } catch (e) {
    console.error(`Error logging ${nodeName}:`, e);
  }
}

export async function runLabelUpload(listIds?: string[], userQuery?: string): Promise<GraphState> {
  const apiKey = import.meta.env.VITE_LANGSMITH_API_KEY;
  const endpoint = import.meta.env.VITE_LANGSMITH_ENDPOINT;
  const project = import.meta.env.VITE_LANGSMITH_PROJECT;

  const parentRunId = crypto.randomUUID();
  const workflowStartTime = new Date();

  // Set global parent run ID for all nodes to use
  currentParentRunId = parentRunId;

  // Parent run
  if (apiKey && endpoint) {
    try {
      await fetch(`${endpoint}/api/v1/runs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
        },
        body: JSON.stringify({
          id: parentRunId,
          name: "BI – Nahrání štítků",
          run_type: "chain",
          inputs: { listIds, userQuery },
          start_time: workflowStartTime.toISOString(),
          session_name: project,
        }),
      });
    } catch (e) {
      console.error("Error creating parent run:", e);
    }
  }

  // Run workflow with selected list IDs and/or user query
  const result = await graph.invoke({ 
    listIds: listIds || [],
    userQuery: userQuery || undefined,
  });

  // Close parent run
  if (apiKey && endpoint) {
    const workflowEndTime = new Date();
    try {
      await fetch(`${endpoint}/api/v1/runs/${parentRunId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
        },
        body: JSON.stringify({
          end_time: workflowEndTime.toISOString(),
          outputs: {
            cards_count: result.cards?.length,
            extracted_count: result.extractedData?.length,
          },
        }),
      });
    } catch (e) {
      console.error("Error closing parent run:", e);
    }
  }

  // Clear global parent run ID
  currentParentRunId = undefined;

  return result as GraphState;
}
