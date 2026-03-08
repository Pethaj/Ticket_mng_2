import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import os from "os";

const EMAIL = process.env.PLAYWRIGHT_EMAIL || "hajduk.pt@gmail.com";
const PASSWORD = process.env.PLAYWRIGHT_PASSWORD || "Pixel112";
const UPLOAD_URL = "https://app.zaslat.cz/shipments";

export async function uploadFileToZaslat(xlsBase64: string): Promise<{
  success: boolean;
  message: string;
  uploadedAt?: string;
}> {
  let browser = null;
  let tempFilePath = "";

  try {
    console.log("🚀 Spouštím Playwright...");
    browser = await chromium.launch();
    const context = await browser.createBrowserContext();
    const page = await context.newPage();

    // Vytvořit dočasný soubor z Base64
    tempFilePath = path.join(os.tmpdir(), `shipments-${Date.now()}.xlsx`);
    const buffer = Buffer.from(xlsBase64, "base64");
    fs.writeFileSync(tempFilePath, buffer);
    console.log(`📄 Soubor vytvořen: ${tempFilePath}`);

    // Navigace na stránku
    console.log(`📍 Jdu na ${UPLOAD_URL}`);
    await page.goto(UPLOAD_URL, { waitUntil: "networkidle" });

    // Přihlášení
    console.log("🔑 Přihlašuji se...");
    await page.fill('input[type="email"]', EMAIL);
    await page.fill('input[type="password"]', PASSWORD);
    
    // Klik na tlačítko přihlášení
    await page.click('button[type="submit"]');
    
    // Čekání na přesměrování po přihlášení
    await page.waitForURL("**/shipments**", { timeout: 10000 });
    console.log("✅ Přihlášení úspěšné");

    // Čekání na nabití stránky
    await page.waitForTimeout(2000);

    // Hledání upload tlačítka
    console.log("🔍 Hledám upload tlačítko...");
    const uploadButton = await page.locator('[data-tid="shipmentsUploadFileButton"]').first();
    
    if (!uploadButton) {
      throw new Error("Upload tlačítko nenalezeno");
    }

    // Klik na upload tlačítko
    await uploadButton.click();
    console.log("✓ Upload tlačítko kliknuto");

    // Čekání na file input
    await page.waitForTimeout(1000);
    
    // Nahrání souboru
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles(tempFilePath);
    console.log("📤 Soubor nahrán do inputu");

    // Čekání na zpracování/submit
    await page.waitForTimeout(2000);

    // Hledání confirm/submit tlačítka (podle zaslat.cz UI)
    const submitButton = await page.locator('button:has-text("Nahrát")').first();
    if (submitButton) {
      await submitButton.click();
      console.log("✓ Submit tlačítko kliknuto");
      await page.waitForTimeout(3000);
    }

    console.log("✅ Nahrávání dokončeno");

    await browser.close();
    
    // Smazání dočasného souboru
    if (fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
      console.log("🗑️ Dočasný soubor smazán");
    }

    return {
      success: true,
      message: "Soubor byl úspěšně nahrán na zaslat.cz",
      uploadedAt: new Date().toISOString(),
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Neznámá chyba";
    console.error("❌ Chyba při nahrávání:", errorMessage);

    if (browser) {
      await browser.close();
    }

    // Smazání dočasného souboru i při chybě
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }

    return {
      success: false,
      message: `Chyba při nahrávání: ${errorMessage}`,
    };
  }
}
