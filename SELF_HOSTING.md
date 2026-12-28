# Self-Hosting EmploStart on Localhost ($0 Offline & Local-First)

Run EmploStart 100% locally on Windows, macOS, or Linux with zero paid hosting, zero tracking, and zero forced login.

## 1. Fork & Clone

1. Fork `https://github.com/Diocese-trees/EmploStart` on GitHub (or clone directly):
   ```bash
   git clone https://github.com/<YOUR-USERNAME>/EmploStart.git
   cd EmploStart
   ```

## 2. Prerequisites

- **Node.js 20 LTS+** (for `npm test` and prompt mirror checks)
- **Python 3** (or any static HTTP server, e.g. `npx serve`)
- **Optional `$0` Local AI:** [Ollama](https://ollama.com/) running locally on `http://127.0.0.1:11434`

## 3. Configure Environment Safely (Optional)

By default, EmploStart parses files in your browser and runs **100% offline** with zero `.env` or API keys required. Optional `/api/parse` server parsing never runs unless explicitly opted in.

If you enable optional `$0` cloud sync (Supabase Free Tier) or `$0` AI (Groq / Gemini Free Tier / local Ollama):

```bash
cp .env.example .env.local
```

**Never commit `.env.local` or any real API key.** `.env*` is blocked by `.gitignore` and scanned by `.github/workflows/secret-scan.yml` (`gitleaks`).

## 4. Start Localhost Server

```bash
python3 -m http.server 8080
```

On Windows PowerShell if `python3` is `python`:

```powershell
python -m http.server 8080
```

Open `http://127.0.0.1:8080` in your browser.

## 5. Run Local Tests

```bash
npm test
node tools/generate-prompt-mirrors.mjs --check
```

## Security & Open-Source Boundary

- Resume, CV, portfolio, and LinkedIn PDF files stay on your machine in local browser storage by default.
- Proprietary bite-size expert videos, internal datasets, and Emplowise research stay in the private locked repository (`Emplowise-Private-IP`) and Google Drive (`Emplowise - Managing People Strategically`).
