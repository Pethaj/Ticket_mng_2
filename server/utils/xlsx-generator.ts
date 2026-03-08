import XLSX from "xlsx";
import type { ExtractedCardData } from "../../src/features/label-upload/types";

export function generateXlsFile(tableData: Array<{
  reference: string;
  to_company: string;
  to_firstname: string;
  to_surname: string;
  to_street: string;
  to_zip: string;
  to_city: string;
  to_country: string;
  to_email: string;
  to_phone: string;
  packages: string;
  carrier: string;
  ins: string;
  ins_currency: string;
  from_company: string;
  from_firstname: string;
  from_surname: string;
  from_street: string;
  from_zip: string;
  from_city: string;
  from_country: string;
  from_email: string;
  from_phone: string;
  cod: string;
  cod_currency: string;
  cod_variable: string;
  pickup_branch_location_id: string;
  delivery_branch_location_id: string;
  from_address_id: string;
}>) {
  try {
    // Vytvořit workbook
    const workbook = XLSX.utils.book_new();
    
    // Konvertovat data na sheet
    const worksheet = XLSX.utils.json_to_sheet(tableData);
    
    // Přidat sheet do workbooku
    XLSX.utils.book_append_sheet(workbook, worksheet, "Zásilky");
    
    // Vygenerovat buffer
    const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
    
    return buffer;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Neznámá chyba";
    throw new Error(`Chyba při generování XLS: ${errorMessage}`);
  }
}

export function generateXlsBase64(tableData: Parameters<typeof generateXlsFile>[0]): string {
  const buffer = generateXlsFile(tableData);
  return buffer.toString("base64");
}
