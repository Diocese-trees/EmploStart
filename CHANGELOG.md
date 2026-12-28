# EmploStart Changelog

All notable changes are organized by version inside [`changelog/`](changelog/), with a record of previous audit and planning documents inside [`changelog/previous-docs/`](changelog/previous-docs/README.md).

---

## [v0.045b] - 2026-12-28 (Non-Technical Summary)

- **Cleaner, faster onboarding.** Added a full-bleed Splash screen, 12 rotating hero hooks, a 6-card swipeable quiz, and a Finish Profile step with photo, CV, portfolio, and social links.
- **3D-flip Profile Business Card & honest zero-default charts.** Flip the card to view links and attachments, and scroll or swipe up on the 4 graphs to inspect detailed breakdowns.
- **Focused live Helping Hand chatroom.** Unified offline 11-topic guidance with optional server-backed Gemini chat, plus reserved Moderator and Mentor presence seats.
- **Flair business-card Tools, thumbnail Resources & 8 Video series.** All 6 tools remember inputs locally, Resources open fullscreen with `Download` + `TL;DR`, and Videos show clean icon series tiles.
- **Unified icons and stronger security kept intact.** Standardized all SVG icon strokes and wired the chatroom directly to the hardened `v0.03` `/api/ai` proxy.

### [v0.045b] Technical Version

Full record: [`changelog/v0.045b/README.md`](changelog/v0.045b/README.md)

| Area | Files Changed | Technical Change |
| --- | --- | --- |
| UI/UX Port | `index.html`, `css/v4-shell.css`, `js/emplobot-v4.js` | Ported Alpha `v4.5` shell, 3D-flip card, zero-default SVG charts, 6 flair business cards, 14 thumbnail Resources + `<dialog>` viewer, 8 Video series tiles, and custom themed scrollbars. |
| AI Proxy Wiring | `js/emplobot-v4.js` | Replaced `/api/emplobot` calls with hardened Vercel `/api/ai` endpoint (`EMPLOSTART_ALLOW_SERVER_AI`, `gemini-3.5-flash-lite`, `x-goog-api-key`, rate limit, PII redaction). |
| Icon Hygiene | `js/emplobot-v4.js` | Standardized `makeFlatIcon()` `stroke-width` to `1.75` across all inline SVGs. |
| Offline PWA | `sw.js` | Precached `./css/v4-shell.css` and `./js/emplobot-v4.js`; bumped `CACHE_NAME` to `emplostart-offline-v2026-12-28-v0.045b`. |

---

## [v0.03] - 2026-12-28 (Non-Technical Summary)

- **Your files stay on your device by default.** EmploStart now reads resumes, CVs, and LinkedIn PDFs directly inside your browser instead of uploading them automatically.
- **Server AI keys are locked down.** Hosted AI keys stay off unless the site owner turns them on, preventing strangers from draining free API quotas.
- **Upgraded AI connection and safety.** Updated Google Gemini to a current supported model and stopped putting API keys in web addresses.
- **Stronger and more honest local storage.** Removed a shared default vault password and switched to per-browser random keys or your own passphrase, with clear docs.
- **Cloud login stays reliable.** When optional Supabase sync is used, expired login tokens now refresh automatically or safely switch back to local mode.
- **Clearer LinkedIn feedback.** Replaced the old 0-100 score with four plain readiness bands and exact checklist counts.
- **Cleaner flat design.** Removed blur and shadow effects from the top header and bottom navigation bar for better brand consistency.
- **Better offline reliability.** Added missing scripts and data files to the offline cache so the app loads cleanly without internet.
- **Complete API and security docs.** Updated the API specification, locked GitHub automation to exact verified revisions, and corrected the README architecture note.
- **Demo files and stress tests added.** Added sample CV, portfolio, LinkedIn bio, and Instagram bio files with automated tests to prove every tool works.

---

## [v0.03] - 2026-12-28 (Technical Version)

Detailed per-commit logs: [`changelog/v0.03/README.md`](changelog/v0.03/README.md)

| ID | Files Changed | Technical Change |
| --- | --- | --- |
| `BB-01 / IA-01` | `js/profile-ingestor.js`, `privacy.html`, `SELF_HOSTING.md`, `README.md` | Changed `ingestFile(file, opts)` to parse locally via browser extractors by default. Gated `/api/parse` POST behind explicit `{ allowServerParse: true, serverParseConsent: true }`. Aligned privacy and self-hosting disclosures. |
| `IA-02` | `api/ai.js` | Changed `allowServerKey` default to `false`; required `process.env.EMPLOSTART_ALLOW_SERVER_AI === 'true'` deployment kill switch; added optional `EMPLOSTART_SERVER_AI_TOKEN` bearer/header check (`401`) and in-memory per-IP rate limit (20 req / 10 min, `429`). |
| `BB-03` | `api/ai.js`, `js/ai-router.js`, `js/ai-grounding.js`, `supabase/migrations/20261214_0001_emplostart_phase1.sql`, `README.md` | Migrated `gemini-2.5-flash` to `gemini-3.5-flash-lite`; replaced `?key=` query param auth with `x-goog-api-key` header; removed `aiplatform.googleapis.com` `AQ.` branch; expanded `pilot_runs.ai_mode` check constraint with `openrouter_free` and `hf_free`. |
| `BB-02 / IA-03` | `js/vault-crypto.js`, `js/auth-sync.js`, `privacy.html`, `README.md` | Removed hardcoded `'emplostart-local-device'` fallback in `deriveKey()`; replaced silent `plain-fallback` in `encryptVaultPayload()` with explicit error when WebCrypto is unavailable; added `getOrCreateDeviceKey()` (`crypto.getRandomValues(32)`) in `auth-sync.js` and `migrateLegacyEnvelope()` for legacy envelopes. |
| `IA-04` | `js/auth-sync.js` | Persisted `expiresAt` on sign-in; added `isSessionExpiring()` (60 s buffer) and `refreshAccessToken()` using Supabase `grant_type=refresh_token`; persisted rotated tokens only on success; cleared session and reverted badge to `local` on refresh failure. |
| `BB-04` | `js/pilot-v1.js`, `tests/phase3-pilot.test.mjs` | Replaced numeric `0-100` `score` in `auditLinkedInSmo()` with `readinessBand` (`Competitive`, `Evidence-Backed`, `Developing`, `Foundation`), `passedCount`, and `totalCount`. |
| `BB-07` | `css/app.css`, `tests/phase3-pilot.test.mjs` | Removed `backdrop-filter: blur(8px)` on `.site-header` and `backdrop-filter: blur(12px)` plus `box-shadow` on `.bottom-nav`; kept `@media (prefers-reduced-motion: reduce)`; added CSS guardrail test. |
| `BB-06` | `api/analyze.js`, `js/ai-grounding.js` | Marked optional/experimental modules explicitly in header docblocks as isolated from primary Alpha flows. |
| `BB-05` | `sw.js`, `tests/phase4-contracts.test.mjs` | Added all missing `index.html` scripts (`js/engines/*.js`, `prompt-compiler.js`, `engine-bridge.js`, `prompt-library.js`, `challenge-30.js`, `guided-chat.js`, `typed-question.js`) and all `data/*.json` files to `PRECACHE_URLS`; bumped `CACHE_NAME` to `emplostart-offline-v2026-12-27-r13`. |
| `IA-05` | `docs/openapi-sync-v1.yaml`, `tests/phase4-contracts.test.mjs` | Expanded OpenAPI 3.1 contract to document `/api/parse`, `/api/convert`, `/api/analyze`, and `/api/ai` (5 MB limits, auth, rate limits, status codes) alongside `/api/health` and `/api/vault/{clientId}`. |
| `IA-06` | `.github/workflows/ci.yml`, `pages.yml`, `secret-scan.yml`, `tests/phase4-contracts.test.mjs` | Pinned `actions/checkout`, `setup-node`, `configure-pages`, `upload-pages-artifact`, `deploy-pages`, and `gitleaks/gitleaks-action` to verified 40-char commit SHAs. |
| `DOC-01` | `README.md` | Corrected frontend stack description from "Vanilla ES Modules" to classic `<script defer>` modules attached to `window`. |
| `TEST-01` | `tests/fixtures/demo/*`, `tests/stress-demo.test.mjs` | Added synthetic CV, portfolio CSV, LinkedIn bio, and Instagram bio fixtures plus 50-iteration stress test and Phase 1–4 regression tests. |

### Verification Status
- `npm test`: **PASS (108 / 108)**
- `node tests/e2e-smoke.mjs`: **PASS** (`360x800`, `412x915`, `1366x768`)
- `node tools/generate-prompt-mirrors.mjs --check`: **PASS** (`14` files)
- `gitleaks` CLI: **NEEDS VALIDATION** (not installed locally; runs in `.github/workflows/secret-scan.yml`)
