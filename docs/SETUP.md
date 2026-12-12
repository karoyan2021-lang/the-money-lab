# Einmalige Einrichtung – The Money Lab

Nach dieser Einrichtung läuft alles in GitHub Actions. Dein PC und Claude werden nicht gebraucht.

## 1. Secrets anlegen
Repo → **Settings → Secrets and variables → Actions → New repository secret**

| Secret | Pflicht | Woher |
|---|---|---|
| `GEMINI_API_KEY` | ja (oder Groq) | aistudio.google.com → Get API key (kostenlos) |
| `GROQ_API_KEY` | empfohlen | console.groq.com → API Keys (kostenlos, wird zuerst genutzt) |
| `CLOUDFLARE_ACCOUNT_ID` | ja | dash.cloudflare.com → rechts „Account ID“ |
| `CLOUDFLARE_API_TOKEN` | ja | My Profile → API Tokens → Vorlage „Workers AI“ |
| `ZERNIO_API_KEY` | ja | zernio.com → kostenlos registrieren → YouTube-Kanal verbinden → API Keys |
| `ZERNIO_YOUTUBE_ACCOUNT_ID` | optional | nur nötig, wenn mehrere YouTube-Kanäle in Zernio verbunden sind |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | empfohlen | Fehler- und Erfolgsmeldungen |
| `PEXELS_API_KEY` | optional | pexels.com/api: kostenlose Fotos für B-Roll-Szenen |
| `YOUTUBE_API_KEY` | optional | Google Cloud → YouTube Data API v3 → API-Schlüssel (Konkurrenzanalyse, Statistiken) |

Hinweis: Uploads über ein eigenes, ungeprüftes YouTube-API-Projekt werden von YouTube dauerhaft auf „privat“ gesperrt. Deshalb läuft der Upload über Zernio, das eine geprüfte App nutzt.

## 2. Tests
Actions → **The Money Lab – daily video** → *Run workflow*
1. `render_test`: Video, Short, Thumbnail und Qualitätsprüfung, ohne Upload
2. `zernio_private_test`: lädt sofort **privat** auf YouTube hoch

## 3. Täglichen Betrieb aktivieren
In `config/settings.json` den Wert `"scheduled_mode": "render_test"` auf `"daily"` ändern.
Danach wird jeden Tag ein Video um 15:00 Uhr New Yorker Zeit veröffentlicht und ein Short um 12:00 Uhr New Yorker Zeit.

## Wo du den Status siehst
- `data/status.json`: letzter Lauf (Erfolg, Qualitätsstopp oder Fehler)
- `data/runs/`: Protokolle · `data/previews/`: Vorschaubilder und Thumbnails
- Actions → Lauf → Artifacts: Video-Dateien (14 Tage)
