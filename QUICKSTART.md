# ⚡ Quick Start Guide

## 30 sekund k běžící aplikaci

### 1. Instalace
```bash
cd /Users/petrhajduk/Documents/Code/Ticket_mng_2
npm install
```

### 2. Environment Variables
Vytvoř `.env.local`:
```env
VITE_TRELLO_LIST_ID=<tvůj_list_id>
VITE_TRELLO_API_KEY=<tvůj_api_key>
VITE_TRELLO_TOKEN=<tvůj_token>
VITE_OPENROUTER_API_KEY=<tvůj_api_key>
VITE_LANGSMITH_API_KEY=<tvůj_api_key>
VITE_LANGSMITH_ENDPOINT=https://api.smith.langchain.com
VITE_LANGSMITH_PROJECT=Ticket_mng_2
```

### 3. Spuštění
```bash
npm run dev
```

Otevři: http://localhost:5173

### 4. Klikni na tlačítko
"☁️ BI – Nahrání štítků" a sleduj zpracování.

---

## 📋 Co dělá?

```
Trello Cards → AI Extract → XLS Generate → Zaslat.cz Upload
```

1. **Načte karty** z tvého Trello listu
2. **Extrauje data** z textu karty (AI)
3. **Vytvoří XLS** soubor
4. **Nahraje** na zaslat.cz (Playwright)

---

## 🔑 Kde vzít API Keys?

| Služba | URL |
|--------|-----|
| Trello | https://trello.com/app-key |
| OpenRouter | https://openrouter.ai/keys |
| LangSmith | https://smith.langchain.com |

---

## 🐛 Když něco nefunguje

| Problém | Řešení |
|---------|--------|
| "Cannot find module" | `npm install` |
| Port 3001 obsazený | `lsof -i :3001` |
| XLS se negeneruje | Zkontroluj Trello credentials |
| Playwright timeout | Zkontroluj internet |

---

## 📚 Více info

- `README.md` - Full dokumentace
- `INSTALLATION.md` - Detailní instalace
- `IMPLEMENTATION.md` - Technické detaily

---

**Hotovo! Běží? 🚀**
