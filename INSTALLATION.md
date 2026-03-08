# 📖 Instalační Guide

## Krok 1: Příprava

### Instalace Node.js
Ujistěte se, že máte Node.js 18+ nainstalován:

```bash
node --version  # mělo by být v18 nebo vyšší
```

## Krok 2: Instalace Dependencies

```bash
cd /Users/petrhajduk/Documents/Code/Ticket_mng_2
npm install
```

Instalace si vezme 2-5 minut. Playwright si stáhne Chromium.

## Krok 3: Environment Variables

Vytvořte soubor `.env.local` v root složce:

```bash
touch .env.local
```

Otevřete v editoru a přidejte:

```env
# Trello
VITE_TRELLO_LIST_ID=your_list_id
VITE_TRELLO_API_KEY=your_api_key
VITE_TRELLO_TOKEN=your_token

# LangSmith (logging)
VITE_LANGSMITH_API_KEY=your_langsmith_key
VITE_LANGSMITH_ENDPOINT=https://api.smith.langchain.com
VITE_LANGSMITH_PROJECT=your_project_name

# OpenRouter (LLM API)
VITE_OPENROUTER_API_KEY=your_openrouter_key

# Zaslat.cz (Playwright - OPTIONAL)
# Pokud je chceš zmenit:
PLAYWRIGHT_EMAIL=hajduk.pt@gmail.com
PLAYWRIGHT_PASSWORD=Pixel112
```

**Kde vzít credentials?**

- **Trello**: https://trello.com/app-key
- **OpenRouter**: https://openrouter.ai/keys
- **LangSmith**: https://smith.langchain.com/

## Krok 4: Spuštění

### Development (vývoj)

```bash
npm run dev
```

Mělo by se zobrazit:

```
✅ Backend běží na http://localhost:3001
  VITE v7.3.1  ready in 456 ms

  ➜  Local:   http://localhost:5173/
  ➜  press h + enter to show help
```

Otevřete http://localhost:5173 v prohlížeči

### Production Build

```bash
npm run build
```

Vytvoří `dist/` folder s optimalizovanými soubory.

## Krok 5: Spuštění Workflow

1. Otevřete http://localhost:5173
2. Klikněte na tlačítko **"☁️ BI – Nahrání štítků"**
3. Sledujte progress:
   - 🔄 Načítám karty z Trella...
   - ✅ Zpracování dokončeno!
4. Detaily výsledků vidíte v detailech

## 🧪 Testing bez Playwrightu

Pokud nechcete spouštět Playwright (stahování Chromium je velké):

1. Zastavte server (`Ctrl+C`)
2. V `server/routes/upload-zaslat.ts` zakomentujte Playwright část
3. Vraťte mock response:

```typescript
export async function uploadZaslat(req: Request, res: Response) {
  return res.json({
    success: true,
    message: "Mock: Nahrávání by mohlo začít",
    uploadedAt: new Date().toISOString(),
  });
}
```

## 🐛 Troubleshooting

### "EADDRINUSE" - Port 3001 obsazený

```bash
# Najít co běží na portu 3001
lsof -i :3001

# Nebo použít jiný port v server/index.ts
```

### "Cannot find module" chyby

```bash
# Reinstalace
rm -rf node_modules package-lock.json
npm install
```

### Playwright stažení selhalo

```bash
# Ruční instalace Chromium
npm install --save-dev @playwright/browser
```

### Frontend se nevidí

Zkontrolujte:
- Je spuštěn server? (`npm run dev`)
- Otevřete správný port: http://localhost:5173
- Nejste za VPN?

## ✅ Kontrolka Zdraví

```bash
# Zkontrolujte backend
curl http://localhost:3001/health

# Mělo by vrátit:
# {"status":"ok"}
```

## 📚 Další Info

Viz `README.md` pro:
- API dokumentaci
- Workflow popis
- Vercel deployment instrukce
