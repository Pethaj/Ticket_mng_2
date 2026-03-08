# 📋 Souhrn Implementace

## Co bylo přidáno?

### 1️⃣ Backend (Express Server)
- **server/index.ts** - Express aplikace na portu 3001
- **server/routes/create-xls.ts** - API endpoint pro generování XLS
- **server/routes/upload-zaslat.ts** - API endpoint pro Playwright nahrávání
- **server/utils/xlsx-generator.ts** - Generátor XLS souborů
- **server/utils/playwright-upload.ts** - Playwright automatizace pro zaslat.cz

### 2️⃣ Frontend (React)
- **src/features/label-upload/graph.ts**
  - Přidány nody: `createXlsFile` a `uploadToZaslat`
  - Rozšířen StateAnnotation o `xlsBase64` a `uploadResult`
  - Aktualizovány hrany v grafu
  
- **src/features/label-upload/LabelUploadButton.tsx**
  - Vylepšená UI s ikonkami a statusem
  - Lepší UX s progress indikátory
  - Zobrazení výsledků s detaily

- **src/features/label-upload/types.ts**
  - Aktualizovan GraphState interface

### 3️⃣ Konfigurace
- **package.json** - Přidány dependencies a scripts
  - `concurrently` - spouštění obou serverů najednou
  - `express` - web framework
  - `playwright` - automatizace
  - `xlsx` - generování souborů
  - `tsx` - TypeScript runner
  
- **tsconfig.server.json** - TypeScript config pro backend
- **.eslintignore** - Ignorace serveru pro ESLint

### 4️⃣ Dokumentace
- **README.md** - Kompletní dokumentace projektu
- **INSTALLATION.md** - Instalační guide

## 🔄 Workflow

```
Frontend Click
    ↓
Trello Cards Load
    ↓
Extract Data (AI)
    ↓
Transform to Table
    ↓
Save JSON
    ↓
Create XLS ← API Call to Backend
    ↓
Upload to Zaslat ← API Call to Backend + Playwright
    ↓
Display Result
```

## 🚀 Co dělat dál?

1. **Instalace**:
   ```bash
   npm install
   ```

2. **Environment Variables** - vytvoř `.env.local` (viz INSTALLATION.md)

3. **Spuštění**:
   ```bash
   npm run dev
   ```

4. **Testování** - otevři http://localhost:5173

## ⚠️ Důležitá Poznámka o Playwright

V `server/utils/playwright-upload.ts` máš heslo `Pixel112` natvrdo:

```typescript
const PASSWORD = "Pixel112";
```

⚠️ **To je bezpečnostní riziko!** Pro production:

1. Přesuň do `.env`:
   ```env
   PLAYWRIGHT_EMAIL=hajduk.pt@gmail.com
   PLAYWRIGHT_PASSWORD=Pixel112
   ```

2. Načti v kódu:
   ```typescript
   const EMAIL = process.env.PLAYWRIGHT_EMAIL || "";
   const PASSWORD = process.env.PLAYWRIGHT_PASSWORD || "";
   ```

3. Přidej `.env` do `.gitignore`

## 📊 Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19 + Vite |
| Backend | Express.js |
| Automation | Playwright |
| Export | XLSX (Excel) |
| AI | LangChain + OpenRouter |
| Logger | LangSmith |
| Type Safety | TypeScript |
| Local Server | `http://localhost:5173` (frontend) + `http://localhost:3001` (backend) |

## 🎯 Deployment

### Localhost
```bash
npm run dev
```

### Vercel
```bash
# Push na GitHub
git push

# V Vercelu:
# - Connect GitHub repo
# - Nastavit environment variables
# - Deploy
```

Vercel automaticky detekuje `package.json` a builduje aplikaci.

## 📝 API Endpoints

| Endpoint | Method | Popis |
|----------|--------|-------|
| `/health` | GET | Health check |
| `/api/create-xls` | POST | Generování XLS |
| `/api/upload-zaslat` | POST | Nahrání na zaslat.cz |

## 🛠️ IDE Setup (Cursor/VSCode)

Doporučená rozšíření:

- ESLint
- TypeScript Vue Plugin
- REST Client (pro testování API)

Nastavení v `.vscode/settings.json`:

```json
{
  "editor.formatOnSave": true,
  "typescript.enablePromptUseWorkspaceTsdk": true
}
```

## 🎓 Jak se to spouští?

### Při `npm run dev`:

1. **Concurrently** spustí:
   - Vite dev server (port 5173)
   - `tsx watch server/index.ts` (port 3001)

2. **Frontend** při buildu:
   - ✅ Vytvořen dev server
   - ✅ Loaded React Plugin
   - ✅ Ready at http://localhost:5173

3. **Backend** při startu:
   - ✅ Loaded Express
   - ✅ Loaded CORS
   - ✅ Listening on :3001

### Při kliknutí na tlačítko:

1. Frontend: Spustí `runLabelUpload()`
2. LangGraph: Sekvence 6 nodů
3. Node 5 (createXlsFile): POST na `/api/create-xls`
4. Backend: Generuje XLS → vrátí Base64
5. Node 6 (uploadToZaslat): POST na `/api/upload-zaslat`
6. Backend: Playwright otevře zaslat.cz, přihlásí se, nahraje soubor
7. UI: Zobrazí výsledek

---

**Vše je hotovo! Můžeš začít s instalací.** 🎉
