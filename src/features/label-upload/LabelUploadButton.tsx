import { useState } from "react";
import { runLabelUpload } from "./graph";
import type { GraphState } from "./types";

const TRELLO_LISTS = [
  { id: "6904c690f7071bf51e8383ee", name: "AY" },
  { id: "68cc0703e885fb6b988e4338", name: "BI" },
  { id: "6854233715170d2fbb6b53fd", name: "BL" },
  { id: "665e2edc09700ac2c42b9381", name: "MP" },
  { id: "67d302023369a7a9fa0dffb9", name: "PO" },
  { id: "6824b3b42e7102b464595a78", name: "IP" },
  { id: "67e3cbd6c331e115c969cb14", name: "MNZ" },
  { id: "6731ba73ff2437507a6bd0f0", name: "PL" },
];

export function LabelUploadButton() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<GraphState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedLists, setSelectedLists] = useState<Set<string>>(new Set());
  const [aiMode, setAiMode] = useState(false);
  const [aiQuery, setAiQuery] = useState("");

  const handleListToggle = (listId: string) => {
    const newSelected = new Set(selectedLists);
    if (newSelected.has(listId)) {
      newSelected.delete(listId);
    } else {
      newSelected.add(listId);
    }
    setSelectedLists(newSelected);
  };

  const handleClick = async () => {
    if (selectedLists.size === 0) {
      setError("Prosím vyberte alespoň jeden seznam");
      return;
    }

    setLoading(true);
    setResult(null);
    setError(null);
    try {
      const data = await runLabelUpload(Array.from(selectedLists));
      setResult(data);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  };

  const handleAIQuery = async () => {
    if (!aiQuery.trim()) {
      setError("Prosím zadejte otázku");
      return;
    }

    setLoading(true);
    setResult(null);
    setError(null);
    try {
      const data = await runLabelUpload([], aiQuery);
      setResult(data);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", gap: "1rem", marginBottom: "1.5rem" }}>
        <button
          onClick={() => {
            setAiMode(false);
            setError(null);
          }}
          disabled={loading}
          style={{
            padding: "10px 20px",
            backgroundColor: !aiMode ? "#0052cc" : "#e0e0e0",
            color: !aiMode ? "white" : "black",
            border: "none",
            borderRadius: "4px",
            cursor: loading ? "not-allowed" : "pointer",
            fontWeight: !aiMode ? "bold" : "normal",
            fontSize: "14px",
          }}
        >
          Ruční výběr
        </button>
        <button
          onClick={() => {
            setAiMode(true);
            setError(null);
          }}
          disabled={loading}
          style={{
            padding: "10px 20px",
            backgroundColor: aiMode ? "#0052cc" : "#e0e0e0",
            color: aiMode ? "white" : "black",
            border: "none",
            borderRadius: "4px",
            cursor: loading ? "not-allowed" : "pointer",
            fontWeight: aiMode ? "bold" : "normal",
            fontSize: "14px",
          }}
        >
          AI Příkaz
        </button>
      </div>

      {!aiMode ? (
        <div style={{ marginBottom: "1.5rem" }}>
          <h3>Vyberte Trello seznamy:</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {TRELLO_LISTS.map((list) => (
              <label key={list.id} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <input
                  type="checkbox"
                  checked={selectedLists.has(list.id)}
                  onChange={() => handleListToggle(list.id)}
                  disabled={loading}
                  style={{ width: "18px", height: "18px", cursor: loading ? "not-allowed" : "pointer" }}
                />
                <span>{list.name}</span>
              </label>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ marginBottom: "1.5rem" }}>
          <h3>Zadejte příkaz pro AI:</h3>
          <textarea
            value={aiQuery}
            onChange={(e) => setAiQuery(e.target.value)}
            disabled={loading}
            placeholder="Např. vygeneruj BI štítek, zpracuj BI a AY, nebo vygeneruj všechny"
            style={{
              width: "100%",
              minHeight: "80px",
              padding: "10px",
              fontSize: "14px",
              borderRadius: "4px",
              border: "1px solid #ddd",
              fontFamily: "sans-serif",
              cursor: loading ? "not-allowed" : "text",
            }}
          />
        </div>
      )}

      <button
        onClick={aiMode ? handleAIQuery : handleClick}
        disabled={loading || (!aiMode && selectedLists.size === 0) || (aiMode && !aiQuery.trim())}
        style={{
          padding: "12px 24px",
          fontSize: "16px",
          cursor: loading || (!aiMode && selectedLists.size === 0) || (aiMode && !aiQuery.trim()) ? "not-allowed" : "pointer",
          backgroundColor: loading || (!aiMode && selectedLists.size === 0) || (aiMode && !aiQuery.trim()) ? "#ccc" : "#0052cc",
          color: "white",
          border: "none",
          borderRadius: "6px",
        }}
      >
        {loading ? "Zpracovávám..." : (aiMode ? "Spustit AI příkaz" : `BI – Nahrání štítků (${selectedLists.size} vybrán${selectedLists.size === 1 ? "" : "o"})`)}
      </button>

      {error && (
        <div style={{ marginTop: "1rem", color: "red" }}>
          <strong>Chyba:</strong> {error}
        </div>
      )}

      {result && (
        <div style={{ marginTop: "1rem" }}>
          <p>
            Načteno karet: <strong>{result.cards.length}</strong> | Zpracováno:{" "}
            <strong>{result.extractedData.length}</strong>
          </p>
          <details>
            <summary>Zobrazit výsledky (konzole)</summary>
            <pre style={{ fontSize: "12px", textAlign: "left", maxHeight: "400px", overflow: "auto" }}>
              {JSON.stringify(result.extractedData, null, 2)}
            </pre>
          </details>
        </div>
      )}
    </div>
  );
}
