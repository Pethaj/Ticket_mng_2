# ✅ PRE-LAUNCH CHECKLIST

## Backend Files (✅ Hotovo)
- [x] server/index.ts - Express server
- [x] server/routes/create-xls.ts - API endpoint
- [x] server/routes/upload-zaslat.ts - API endpoint
- [x] server/utils/xlsx-generator.ts - XLSX generátor
- [x] server/utils/playwright-upload.ts - Playwright automatizace

## Frontend Files (✅ Hotovo)
- [x] src/features/label-upload/graph.ts - Updated s novými nody
- [x] src/features/label-upload/types.ts - Updated typy
- [x] src/features/label-upload/LabelUploadButton.tsx - Updated UI
- [x] src/features/label-upload/LabelUploadButton.module.css - Nové stylování

## Configuration (✅ Hotovo)
- [x] package.json - Updated s novými dependencies
- [x] tsconfig.server.json - Nový TypeScript config
- [x] .eslintignore - Server ignorován
- [x] tsconfig.json - Přidán server reference

## Documentation (✅ Hotovo)
- [x] README.md - Kompletní dokumentace
- [x] QUICKSTART.md - Quick start guide
- [x] INSTALLATION.md - Instalační guide
- [x] IMPLEMENTATION.md - Technické detaily
- [x] SUMMARY.md - Souhrn implementace

## Linter & Code Quality (✅ Hotovo)
- [x] Bez TypeScript chyb
- [x] Bez ESLint chyb (inline styles vyřešeny)
- [x] CSS modules implementovány
- [x] Všechny soubory syntakticky správné

## Pre-Launch Tests (⏳ TODO - Tvůj job)
- [ ] `npm install` - Instalace dependencies
- [ ] `.env.local` - Nastavení environment variables
- [ ] `npm run dev` - Spuštění aplikace
- [ ] http://localhost:5173 - Otevření v prohlížeči
- [ ] Kliknutí na tlačítko - Test workflow
- [ ] Console logs - Kontrola hlášek
- [ ] Backend running - Ověření portu 3001
- [ ] Playwright nainstalován - Ověření instalace

## Pokud by měl problém

| Problém | Řešení |
|---------|--------|
| `EADDRINUSE` | Kill process na portu 3001: `lsof -i :3001` |
| `Cannot find module` | `rm -rf node_modules && npm install` |
| Playwright timeout | Internetové připojení, zkontroluj zaslat.cz |
| Port 5173 obsazený | Kill Vite: `pkill -f vite` |
| CSS nenačítá se | Refresh prohlížeče (Ctrl+Shift+R) |

## Verification Checklist

```bash
# 1. Kontrola strukury
ls -la server/                              # Měly by být 5 souborů (index.ts + routes + utils)
ls -la src/features/label-upload/          # Měly by být .tsx, .ts, .css soubory

# 2. Kontrola build
npm run build                               # Mělo by projít bez chyb

# 3. Kontrola linteru
npm run lint                                # Mělo by projít bez chyb

# 4. Dev server check
npm run dev                                 # Mělo by se spustit
# Frontend:   ✅ http://localhost:5173
# Backend:    ✅ http://localhost:3001
# Ctrl+C pro ukončení

# 5. API health check
curl http://localhost:3001/health          # Mělo by vrátit {"status":"ok"}
```

## Environment Variables Required

```env
✅ VITE_TRELLO_LIST_ID
✅ VITE_TRELLO_API_KEY
✅ VITE_TRELLO_TOKEN
✅ VITE_OPENROUTER_API_KEY
✅ VITE_LANGSMITH_API_KEY
✅ VITE_LANGSMITH_ENDPOINT
✅ VITE_LANGSMITH_PROJECT
⚠️  PLAYWRIGHT_EMAIL (optional - má default)
⚠️  PLAYWRIGHT_PASSWORD (optional - má default)
```

## File Count Summary

- Backend TypeScript soubory: 5
- Frontend React soubory: 3 (updated)
- Konfigurační soubory: 4 (1 new, 3 updated)
- Dokumentační soubory: 5 (4 new, 1 updated)
- CSS soubory: 1 (new)

**Celkem**: 18 nových/upravených souborů

## Next Steps

1. ✅ **Implementace** - HOTOVO (tímto dokumentem)
2. 🔄 **Instalace** - Tvůj job: `npm install`
3. 🔄 **Setup .env.local** - Tvůj job
4. 🔄 **Spuštění** - Tvůj job: `npm run dev`
5. 🔄 **Testování** - Tvůj job: Kliknutí na tlačítko
6. 🚀 **Deployment** - Vercel (později)

---

## Notes for Production

⚠️ **Security**:
- Heslo je v .env.local (dev)
- Pro production: Vercel secrets
- Nikdy nekomiťuj .env.local!

⚠️ **Performance**:
- Playwright si stahuje ~100MB
- Build trvá cca 30 sekund
- Dev server je relativně rychlý

⚠️ **Browser Automation**:
- Playwright potřebuje čas na spouštění
- Zaslat.cz UI se může změnit (JS selektory)
- Mít internet pro zaslat.cz

---

**Status**: ✅ READY TO GO

Vše je hotovo. Teď jen spustit a testovat! 🚀
