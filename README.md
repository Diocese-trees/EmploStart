<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/img/logo-emplostart-reverse-1200.png">
    <img src="assets/img/logo-emplostart-primary-1200.png" alt="EmploStart" width="320">
  </picture>
</p>

<h3 align="center">The job market is the problem, you are not.</h3>

<p align="center">
  A permanently free, offline-first career readiness platform by <strong>Emplowise</strong>. Built to turn your CV, portfolio CSV, and official LinkedIn Profile PDF into verifiable career proof at $0 cost with zero forced account.
</p>

<p align="center">
  <a href="https://emplostart.vercel.app/">
    <img src="https://img.shields.io/badge/EmploStart%20Vercel-Live-065f46?style=flat-square" alt="EmploStart Vercel Live">
  </a>
  <a href="https://emplowise.vercel.app/">
    <img src="https://img.shields.io/badge/Emplowise%20Main-Live-065f46?style=flat-square" alt="Emplowise Main Live">
  </a>
  <a href="https://github.com/Diocese-trees/EmploStart/actions/workflows/secret-scan.yml">
    <img src="https://github.com/Diocese-trees/EmploStart/actions/workflows/secret-scan.yml/badge.svg" alt="Secret Scan">
  </a>
  <a href="https://github.com/Diocese-trees/EmploStart/releases/tag/v2026.12.14-locked">
    <img src="https://img.shields.io/badge/Locked%20Release-v2026.12.14-059669?style=flat-square" alt="Locked Release v2026.12.14">
  </a>
</p>

---

## Live Deployments & Ecosystem Repositories

| Project | Role | Live URL | GitHub Repository |
| :--- | :--- | :--- | :--- |
| **EmploStart App** | Offline-first Pilot v1 workspace, Explainer, and User Manual | [emplostart.vercel.app](https://emplostart.vercel.app/) *(Primary)* · [Cloudflare Workers](https://emplostart.emplowise.workers.dev/) · [Railway](https://emplostart-production.up.railway.app/) · [GitHub Pages](https://diocese-trees.github.io/EmploStart/) | [`Diocese-trees/EmploStart`](https://github.com/Diocese-trees/EmploStart) |
| **Emplowise Main Website** | Corporate HR outsourcing platform, Services, Pricing, Emplobot & Docs | [emplowise.vercel.app](https://emplowise.vercel.app/) *(Primary)* · [Cloudflare Workers](https://emplowise.emplowise.workers.dev/) · [Railway](https://emplowise-production.up.railway.app/) · [GitHub Pages](https://diocese-trees.github.io/Emplowise-Website-Phase-I/) | [`Diocese-trees/Emplowise-Website-Phase-I`](https://github.com/Diocese-trees/Emplowise-Website-Phase-I) |
| **Emplowise Docs** | Brand kit source of truth, design tokens, DOCX/PPTX & PDF generators | N/A | [`Diocese-trees/Emplowise-Docs`](https://github.com/Diocese-trees/Emplowise-Docs) |
| **Private IP Repository** | Locked bite-size videos, internal datasets, and proprietary research | N/A | [`Diocese-trees/Emplowise-Private-IP`](https://github.com/Diocese-trees/Emplowise-Private-IP) *(private)* |

---

## Website Preview (Desktop & Mobile · Light & Dark Mode)

### Desktop (`1440 × 900`)

| Light Mode | Dark Mode |
| :---: | :---: |
| ![EmploStart Desktop Light Mode](docs/media/desktop-light.png) | ![EmploStart Desktop Dark Mode](docs/media/desktop-dark.png) |

### Mobile (`375 × 812`)

| Light Mode | Dark Mode |
| :---: | :---: |
| <img src="docs/media/mobile-light.png" width="280" alt="EmploStart Mobile Light Mode"> | <img src="docs/media/mobile-dark.png" width="280" alt="EmploStart Mobile Dark Mode"> |

---

## What Works Today

- **Local-First Vault & Optional WebCrypto Backup (`$0`)**: Stores working state locally in browser `localStorage` (`emplostart_vault_v2`) and supports offline IndexedDB backup envelopes encrypted via WebCrypto `AES-GCM-256` (`PBKDF2`, 100k iterations) using a user passphrase or per-browser random key (no fixed repo passphrase, no silent plaintext fallback), paired with an offline PWA Service Worker (`sw.js`) and `Shared PC` auto-wipe toggle.
- **Dual-Mode Auth & Optional `$0` Sync (`js/auth-sync.js`)**: Runs `Local · Offline Ready` with zero forced login, plus an interactive `#mode-badge` modal for optional Supabase Free Tier sync or one-click `.json` local vault export.
- **Zero-Scraping Browser File Ingestion (`js/profile-ingestor.js`)**: Parses `.docx` (native ZIP + XML), `.pdf` (including `FlateDecode` streams), `.csv` portfolios, `.txt`/`.md`, and official **LinkedIn Profile PDF** exports inside the browser by default (zero automatic upload to `/api/parse`), producing one canonical `CandidateProfile` JSON schema with line/row citations.
- **Pilot v1 Live Modules & Gamified Quest (`js/pilot-v1.js`)**: Covers **ATS Analyzer**, **Master CV Builder**, **LinkedIn SMO Audit**, **LinkedIn Content Pillars** (4 pillars), and **LinkedIn Content Types** (4 formats), tracked by the 4-step `#pilot-quest-strip` readiness bar.
- **Interactive Model Context Builder (`js/context-manager.js`)**: Feed context via custom details, file uploads (PDF/DOCX/CSV), or a 4-question mini-questionnaire, and delete any entry or wipe all model context on command.
- **`$0` Multi-Provider AI Router & Gemini Conversation (`js/ai-router.js`, `js/ai-grounding.js`)**: Priority route across `deterministic` (offline) -> `ollama_local` (`$0` offline) -> `groq_free` -> `openrouter_free` -> `gemini_free` (`gemini-3.5-flash-lite` multi-turn conversation), enforcing `source_quote` grounding and blocking unverified numbers.
- **Separate Explainer Page & PDF Manual**: Dedicated explainer at [`what-is-emplostart.html`](what-is-emplostart.html) and compiled PDF manual at [`docs/EmploStart-User-Manual.pdf`](docs/EmploStart-User-Manual.pdf).

---

## Tool Stack

- **Frontend & PWA**: Classic `<script defer>` browser modules attached to `window` (zero bundler required), Brand Kit 2026 CSS Design Tokens (`Outfit` + `Plus Jakarta Sans`), Service Worker (`sw.js`), Web Manifest (`manifest.webmanifest`)
- **Offline Storage & Security**: IndexedDB + WebCrypto (`AES-GCM-256`), `sessionStorage`-only AI keys, automatic PII redaction (`[REDACTED_EMAIL]`, `[REDACTED_PHONE]`, `[REDACTED_ID]`), `gitleaks` CI secret scanning
- **Local Parsers**: Zero-dependency binary `.docx` ZIP/XML extractor, `.pdf` / `FlateDecode` stream parser, RFC-4180 `.csv` parser, and LinkedIn Profile PDF normalizer
- **Optional `$0` Sync & AI**: Supabase Free Tier SQL + RLS (`supabase/migrations/20261214_0001_emplostart_phase1.sql`), Google Gemini Free API, Groq Free Tier, OpenRouter Free, and Local Ollama
- **Contract & QA**: OpenAPI 3.1 (`docs/openapi-sync-v1.yaml`), Node native test runner (`npm test`, 108 tests including `tests/stress-demo.test.mjs`), 3-viewport E2E smoke test, backup funnel (`tools/backup-funnel.ps1`), live audit ([`docs/LIVE_AUDIT_V0045B.md`](docs/LIVE_AUDIT_V0045B.md)), and versioned changelog ([`CHANGELOG.md`](CHANGELOG.md), [`changelog/v0.045b/`](changelog/v0.045b/README.md))
- **v0.045b Highlights**: Animated Splash tagline (`"Give your career a lifeline"`), collapsible desktop sidebar (`236px` -> `64px`), 3D-flip Profile Business Card with zero-default expandable graphs, 6 flair business-card Tools, thumbnail Resources with fullscreen `Download` + `TL;DR` viewer, 8 Video series tiles, and unified 3-radius geometry (`12px` / `8px` / `4px`).

---

## What Is Planned in Future

- **Desktop App (`Tauri v2`)**: Lightweight Rust shell (`~8 MB`) wrapping the exact Web UI + local SQLite + offline Ollama bridge ([`docs/PLATFORM_SYNC_ROADMAP.md`](docs/PLATFORM_SYNC_ROADMAP.md)).
- **Android App (`TBD`)**: Capacitor / Trusted Web Activity build sharing the same `@emplostart/core` logic and OpenAPI 3.1 sync contract.
- **Gated `TBD` Modules**: Nine-topic Bite-Size Expert Video Library, Live Mentor & Profile-Aware Chat, and Full Interview Simulation (proprietary videos and datasets remain in `Emplowise-Private-IP`).
- **Live Cloud Sync UI Polish**: Turnkey `$0` Supabase magic-link sign-in flow wired directly to team/mentor review spaces.

---

## Known Limitations

- **Pilot v1 Scope Only**: Non-pilot features (videos, live mentor chat, interview simulation, native mobile app) remain visibly gated as `TBD`.
- **Image-Only Scanned PDFs**: The zero-dependency PDF parser extracts selectable text streams (`Tj`/`TJ` and `FlateDecode`) and does not run OCR on image-only scans.
- **Static Browser Hosting**: Without optional self-hosted Supabase keys or a localhost PHP/Laravel API, saved context stays local to the active browser/device.
- **LinkedIn Profile PDF Required**: EmploStart never scrapes LinkedIn URLs; users must export and upload their official LinkedIn "Save to PDF" file.

---

## How to Test It (End-User & Localhost)

### Option 1: Live in Browser (`https://emplostart.vercel.app/`)
1. Click **Enter App** on the splash screen to open the workspace.
2. Open the **Tools** tab -> **Feed Context to the Model**, add custom notes, upload a `.pdf`/`.docx`/`.csv` (or LinkedIn Profile PDF), or save the 4-question check-in.
3. Click **Delete** on any item or **Wipe All Context** to verify on-command deletion.
4. Click **Run Pilot Snapshot** to generate your deterministic LinkedIn SMO score, Master CV lines, 4 Content Pillars, and 4 Content Types.
5. In **Settings**, toggle **Enable AI Mode**, select **Google Gemini Free API** (or Groq/OpenRouter/Local Ollama), paste a free-tier session key, then ask questions in **Helping Hand** or run prompts directly via **Your Profile -> Open Tools -> Acronym Framework -> Run with AI**, verifying PII redaction and **Wipe Keys**.

### Option 2: Self-Host on Localhost & Run Automated Tests
See [`SELF_HOSTING.md`](SELF_HOSTING.md) for fork/clone steps, then run:

```bash
npm run serve      # Start local server on http://127.0.0.1:8080
npm test           # Run all 88 automated unit & contract tests
npm run mirrors    # Regenerate api/prompts/P01.txt - P14.txt from JSON
```

---

## Data Collection & Privacy

- **Zero Behavioral Tracking & Zero Telemetry**: EmploStart collects zero analytics, ads, or user telemetry.
- **Local-First Storage**: Resumes, CVs, CSVs, LinkedIn PDFs, and questionnaire answers stay inside your browser's IndexedDB / `localStorage` by default.
- **Session-Only AI Keys & PII Redaction**: Free-tier API keys (`Gemini`, `Groq`, `OpenRouter`) live only in `sessionStorage` (cleared when the tab closes or on **Wipe Keys**). Emails, phone numbers, and ID numbers are masked before any external cloud AI call.
- **Full Legal Pages**: See [`privacy.html`](privacy.html) and [`terms.html`](terms.html).
