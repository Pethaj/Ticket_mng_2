import { Request, Response } from "express";
import { uploadFileToZaslat } from "../utils/playwright-upload";

export async function uploadZaslat(req: Request, res: Response) {
  try {
    const { xlsBase64 } = req.body;

    if (!xlsBase64) {
      return res.status(400).json({
        success: false,
        error: "Chybí xlsBase64",
      });
    }

    const result = await uploadFileToZaslat(xlsBase64);

    if (result.success) {
      return res.json(result);
    } else {
      return res.status(500).json(result);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Neznámá chyba";
    console.error("Chyba v uploadZaslat:", errorMessage);
    return res.status(500).json({
      success: false,
      error: errorMessage,
    });
  }
}
