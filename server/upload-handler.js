import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { chromium } from "playwright";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Endpoint pro nahrávání na zaslat.cz
router.post("/api/upload-to-zaslat", async (req, res) => {
  const { fileBase64, filename } = req.body;

  if (!fileBase64 || !filename) {
    return res.status(400).json({ error: "Chybí povinné parametry (fileBase64, filename)" });
  }

  try {
    // Dekóduj Base64 na buffer
    const fileBuffer = Buffer.from(fileBase64.split(",")[1] || fileBase64, "base64");

    // Vytvořit temp soubor
    const tempDir = path.join(__dirname, "..", "temp-uploads");
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const tempFilePath = path.join(tempDir, filename);
    fs.writeFileSync(tempFilePath, fileBuffer);

    console.log(`📁 Temp soubor vytvořen: ${tempFilePath}`);

      // Spustit Playwright s systémovým Chrome
      console.log("🎮 Spouštím Playwright..."); 
      const browser = await chromium.launch({ 
        headless: true,
        executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
      });
    const page = await browser.newPage();

    try {
      // Přejdi na zaslat.cz login
      console.log("🌐 Naviguju na zaslat.cz...");
      await page.goto("https://app.zaslat.cz/login", { waitUntil: "networkidle" });

      // Vyplň přihlašovací údaje - použij getByRole
      console.log("🔑 Vyplňuji přihlašovací údaje...");
      await page.getByRole("textbox", { name: /e-mail/i }).fill("hajduk.pt@gmail.com");
      await page.getByRole("textbox", { name: /heslo/i }).fill("Pixel112");
      
      // Klikni na Přihlásit
      console.log("⏳ Klikám na Přihlásit...");
      await page.getByRole("button", { name: /přihlásit/i }).click();
      await page.waitForNavigation({ waitUntil: "networkidle" });
      
      console.log("✅ Přihlášení úspěšné");

      // Přejdi na stránku se zásilkami
      console.log("🛍️ Přecházím na stránku zásilek...");
      await page.goto("https://app.zaslat.cz/shipments", { waitUntil: "networkidle" });

      // Najdi a klikni na tlačítko pro nahrávání
      console.log("🔍 Hledám tlačítko pro nahrávání...");
      const uploadButton = await page.locator('[data-tid="shipmentsUploadFileButton"]');
      
      if (await uploadButton.count() === 0) {
        throw new Error("Tlačítko pro nahrávání nebylo nalezeno");
      }

      // Počkej na file chooser a klikni
      console.log("📤 Otevírám dialog pro výběr souboru...");
      const fileChooserPromise = page.waitForEvent("filechooser");
      await uploadButton.click();
      const fileChooser = await fileChooserPromise;

      // Vyber soubor
      console.log(`📎 Nahrávám soubor: ${filename}`);
      await fileChooser.setFiles(tempFilePath);

      // Počkej na nahrání
      await page.waitForTimeout(3000);

      console.log("✅ Soubor nahrán!");

      // Zavři browser
      await browser.close();

      // Smaž temp soubor
      if (fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath);
        console.log(`🗑️  Temp soubor vymazán: ${tempFilePath}`);
      }

      return res.json({
        success: true,
        message: "Soubor byl úspěšně nahrán na zaslat.cz",
        filename: filename,
        filePath: tempFilePath,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("❌ Chyba během Playwright automatizace:", error);
      await browser.close().catch(() => {});
      
      // Smaž temp soubor i při chybě
      if (fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath);
      }
      
      throw error;
    }
  } catch (error) {
    console.error("❌ Chyba při nahrávání:", error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : "Neznámá chyba",
    });
  }
});

export default router;
