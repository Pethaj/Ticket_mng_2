import { Request, Response } from "express";
import { generateXlsBase64 } from "../utils/xlsx-generator";

export async function createXlsRoute(req: Request, res: Response) {
  try {
    const { tableData } = req.body;

    if (!tableData || !Array.isArray(tableData)) {
      return res.status(400).json({
        success: false,
        error: "Chybí tableData nebo není pole",
      });
    }

    const xlsBase64 = generateXlsBase64(tableData);

    return res.json({
      success: true,
      xlsBase64,
      filename: `shipments-${Date.now()}.xlsx`,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Neznámá chyba";
    console.error("Chyba v createXlsRoute:", errorMessage);
    return res.status(500).json({
      success: false,
      error: errorMessage,
    });
  }
}
