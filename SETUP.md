# Ticket Management - Label Upload s Playwright Automatizací

## Nové nody v workflow

### Node 5: `createXlsFile`
Vytváří XLSX soubor z extrahovaných dat. 
- Konvertuje data do formátu očekávaného zaslat.cz
- Ukládá soubor jako Base64 do localStorage
- Připravuje ho pro další krok

### Node 6: `uploadToZaslat`
Automaticky nahrává XLS soubor na zaslat.cz pomocí Playwrightu.
- Komunikuje s backend serverem na portu 3000
- Backend otevře prohlížeč a provede nahrávku
- Přihlášení se dělá automaticky
- Soubor se po nahrání smazuje

## Spuštění aplikace

### 1. Instalace závislostí
```bash
npm install
```

### 2. Spuštění frontendu + backendu
```bash
npm run dev
```

To spustí oba servery zároveň:
- **Frontend**: http://localhost:5173 (React aplikace)
- **Backend**: http://localhost:3000 (Playwright automation)

### 3. Workflow

Kompletní workflow (6 nodů):

1. **fetchTrelloCards** - Stáhne karty z Trella
2. **extractCardData** - Extrahuje informace pomocí LLM
3. **transformToTableFormat** - Transformuje na tabelární formát
4. **saveExtractedData** - Uloží JSON kopii
5. **createXlsFile** ⭐ NOVÝ - Vytvoří XLSX soubor
6. **uploadToZaslat** ⭐ NOVÝ - Nahraje na zaslat.cz

## Konfigurace

### Environment variables (`.env.local`)

Zajistěte, že máte nastavené:

```
VITE_TRELLO_API_KEY=<tvůj-api-key>
VITE_TRELLO_TOKEN=<tvůj-token>
VITE_TRELLO_LIST_ID=<tvůj-list-id>
VITE_OPENROUTER_API_KEY=<tvůj-api-key>
VITE_LANGSMITH_API_KEY=<tvůj-api-key>
VITE_LANGSMITH_ENDPOINT=<endpoint>
VITE_LANGSMITH_PROJECT=<project-name>
```

Pro backend (heslo do zaslat.cz):

```
ZASLAT_PASSWORD=Pixel112
```

## Jak to funguje

### Frontend (React)
```
Tlačítko "Nahrát" 
  ↓
Spustí workflow v graph.ts
  ↓
Nody 1-4: Příprava dat
  ↓
Node 5: Vytvoří XLS soubor v localStorage
  ↓
Node 6: Pošle soubor backendu
  ↓
Čeká na odpověď
```

### Backend (Node.js + Playwright)
```
POST /api/upload-shipments
  ↓
Uložit soubor na disk
  ↓
Otevřít prohlížeč (headless: false = viditelný)
  ↓
Jít na https://app.zaslat.cz/shipments
  ↓
Vyplnit přihlášení
  ↓
Kliknout na tlačítko pro nahrání
  ↓
Vyčkat na dialog pro výběr souboru
  ↓
Nahrát soubor
  ↓
Čekat 3 sekundy
  ↓
Zavřít prohlížeč
  ↓
Odpověď s výsledkem
```

## Řešení problémů

### Backend se nedaří spustit
```bash
# Zkontroluj, že port 3000 je volný
lsof -i :3000

# Pokud je obsazen, zabij proces
kill -9 <PID>
```

### Playwright problém
```bash
# Znovu nainstaluj Playwright s prohlížeči
npx playwright install chromium
```

### CORS chyba
Vite proxy má být v `vite.config.ts` nastavena. Zkontroluj `/api` proxy nastavení.

## Soubory, které byly přidány/změněny

- `src/features/label-upload/graph.ts` - Přidány 2 nové nody
- `server/index.ts` - Nový backend server s Playwright
- `package.json` - Přidány nové dependency
- `vite.config.ts` - Přidán proxy pro API
