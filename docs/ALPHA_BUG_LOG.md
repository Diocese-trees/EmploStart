# EmploStart Alpha Bug Log and Verification Baseline

**Date:** 2026-12-27  
**Repository:** `https://github.com/Diocese-trees/EmploStart.git`  
**Baseline Commit:** `39bfbe8769dc31ac6fa85ae910dcac3862bdbd3d` (`39bfbe8`)  
**Fix Workspace:** `C:\Users\MRNJ2\.gemini\antigravity\scratch\emplostart-fix-clone` (branch `fix/alpha-readiness`)  
**Release Verdict:** Local verification gates **PASS (108 / 108)** on branch `fix/alpha-readiness`; `gitleaks` CLI, live Vercel preview/production, and live Supabase runtime remain **NEEDS VALIDATION** pending Gate A / Gate B approval.

---

## 2. Phase 5 Verification Gates

| Check | Result | Notes |
| --- | --- | --- |
| `npm test` (including `stress-demo.test.mjs`, `phase1-auth-crypto.test.mjs`, `phase3-pilot.test.mjs`, `phase4-contracts.test.mjs`, `vercel-api.test.mjs`) | `PASS` (108 / 108) | 0 failures, 0 skipped. |
| `node tests/e2e-smoke.mjs` | `PASS` | All 3 viewports (`360x800`, `412x915`, `1366x768`) passed. |
| `node tools/generate-prompt-mirrors.mjs --check` | `PASS` | 14 prompt mirror files matched canonical JSON. |
| Localhost Test Server | `PASS` | Running on `http://127.0.0.1:4173` (confirmed free port). |
| `gitleaks` CLI | `NEEDS VALIDATION` | Not installed locally; configured in `.github/workflows/secret-scan.yml` with pinned SHA. |
| Live Vercel / Live Supabase | `NEEDS VALIDATION` | Awaits explicit Gate A (preview) and Gate B (production) approvals. |

---

## 1. Backup and Shadow Copy Inventory

| Artifact Type | Location | Reference |
| --- | --- | --- |
| Primary Local Backup | `C:\Users\MRNJ2\.gemini\antigravity\brain\e8c38344-36bd-478f-a7c4-94b3617b12a3\backups\2026-12-27-pre-alpha-fix\` | `emplostart-pre-alpha-fix-2026-12-27.bundle`, `.zip` |
| Shadow Copy | `C:\Users\MRNJ2\.gemini\antigravity\scratch\backups\emplostart-shadow-2026-12-27\` | `emplostart-shadow-2026-12-27.bundle`, `.zip` |
| GitHub Backup Branch | `origin/backup/pre-alpha-fix-2026-12-27` | Commit `39bfbe8` |
| GitHub Backup Tag | `origin/v2026.12.27-pre-alpha-fix` | Commit `39bfbe8` |

---

## 2. Baseline Verification Results (Commit `39bfbe8`)

| Check | Result | Notes |
| --- | --- | --- |
| `npm test` (after `npm ci`) | `PASS` (96 / 96) | Initially failed on `tests/vercel-api.test.mjs` without `node_modules` (`zod` missing); passed 96/96 after `npm ci`. |
| `node tests/e2e-smoke.mjs` | `PASS` | All 3-viewport checks (`360x800`, `412x915`, `1366x768`) passed. |
| `node tools/generate-prompt-mirrors.mjs --check` | `PASS` | 14 prompt mirror files matched canonical JSON. |
| Live Vercel / Live Supabase / `gitleaks` | `NEEDS VALIDATION` | Not executed in Phase 0. |

---

## 3. Verified Bug Register (`BB-01` through `BB-07` and `IA-01` through `IA-06`)

| ID | Severity | Status | Verified Location | What Is Not Working | Planned Fix |
| --- | --- | --- | --- | --- | --- |
| `BB-01` / `IA-01` | High / Medium | Confirmed | `js/profile-ingestor.js:184-187`, `api/parse.js:138-145`, `privacy.html:37`, `README.md`, `SELF_HOSTING.md:24` | `ingestDocument` POSTs full base64 CV/document contents to `/api/parse` by default when online, contradicting "processed inside your browser" and "Nothing is sent to Emplowise servers" claims. | Make browser-side parsing the default, remove automatic upload to `/api/parse`, gate any optional server parsing behind explicit opt-in consent, and align `privacy.html`, `README.md`, and `SELF_HOSTING.md`. |
| `IA-02` | Medium | Confirmed | `api/ai.js:9, 51`, `api/_shared.js`, `js/ai-router.js` | `allowServerKey` defaults to `true` from the caller body (`z.boolean().optional().default(true)`). Anonymous requests can consume server-held AI keys whenever `EMPLOSTART_ALLOW_SERVER_AI !== 'false'`. | Make server-key usage deployment-owned, ignore caller `allowServerKey` privilege escalation, enforce a safe server kill switch and auth/quota controls, and preserve independent BYOK. |
| `BB-03` | High | Confirmed | `js/ai-router.js:39-40`, `js/ai-grounding.js:21-22`, `api/ai.js:17, 80`, `README.md:65`, `supabase/migrations/20261214_0001_emplostart_phase1.sql:28` | Targets `gemini-2.5-flash` (deprecated Dec 1, 2026), routes `AQ.` keys to `aiplatform.googleapis.com` with `?key=` query auth and no failover, and `pilot_runs.ai_mode` omits `openrouter_free` and `hf_free`. | Pin supported model (`gemini-3.5-flash-lite` or verified current model), centralize endpoint/model config, prefer `x-goog-api-key` header auth where supported, add safe fallback, and align `pilot_runs.ai_mode`. |
| `BB-02` / `IA-03` | High / Medium | Confirmed | `js/vault-crypto.js:39, 56, 77`, `js/auth-sync.js:110`, `js/candidate-vault.js:21`, `privacy.html:37`, `README.md:60` | `emplostart_vault_v2` stores plain JSON, while `vault-crypto.js` derives offline keys from fixed public passphrase `emplostart-local-device` and falls back to `plain-fallback` when Web Crypto is unavailable. | Require high-entropy user or platform-backed key derivation, remove silent `plain-fallback` in favor of explicit error state, support legacy envelope migration/export, and update docs to state exact storage guarantees. |
| `IA-04` | Medium | Confirmed | `js/auth-sync.js:88-91, 122-133` | Stores Supabase `accessToken` and `refreshToken` without token expiry tracking or refresh-token grant calls, causing silent cloud-write failures while UI shows `cloud-sync`. | Persist `expires_at`, refresh expiring access tokens before sync, save rotated tokens only after success, and halt cloud writes while switching to clear local/re-auth state on failure. |
| `BB-04` | Medium | Confirmed | `js/pilot-v1.js:49, 187`, `AGENTS.md` | `auditLinkedInSmo` emits a numeric `0-100` score instead of the four-band rule in `AGENTS.md`. | Replace `0-100` readiness output with documented readiness bands plus checklist pass/total counts. |
| `BB-07` | Medium | Confirmed | `css/app.css:122, 1024`, `AGENTS.md` | `.site-header` uses `backdrop-filter: blur(8px)` (line 122) and line 1024 uses `backdrop-filter: blur(12px)`, violating strict flat/no-blur rules. | Remove `backdrop-filter` blur rules, verify `prefers-reduced-motion`, and add a focused CSS guardrail test. |
| `BB-06` | Low | Confirmed | `api/analyze.js`, `js/ai.js`, `js/ai-grounding.js:114` | `api/analyze.js` and `runGroundedPilotAi` have no verified active user-facing callers in primary Alpha flows. | Isolate or explicitly flag experimental/dormant paths and document active endpoints clearly. |
| `BB-05` | Medium | Confirmed | `sw.js:3-37`, `index.html:877-908` | `PRECACHE_URLS` omits all 6 `js/engines/*.js` scripts, `prompt-compiler.js`, `engine-bridge.js`, `prompt-library.js`, `challenge-30.js`, `guided-chat.js`, `typed-question.js`, and `data/*.json`, breaking offline cold start. | Add all initial-view scripts, engines, and JSON datasets to `PRECACHE_URLS`, bump `CACHE_NAME`, and verify offline cold start in browser/E2E. |
| `IA-05` | Low | Confirmed | `docs/openapi-sync-v1.yaml:1-56` | Documents only `/api/health` and `/api/vault/{clientId}`, omitting `/api/parse`, `/api/convert`, `/api/analyze`, and `/api/ai`. | Expand `docs/openapi-sync-v1.yaml` (or document all active serverless routes with limits, auth, and error contracts) and add a consistency test. |
| `IA-06` | Low | Confirmed | `.github/workflows/ci.yml:14-15`, `pages.yml:21-47`, `secret-scan.yml:14-17` | Third-party GitHub Actions (`checkout@v4`, `setup-node@v4`, `configure-pages@v5`, `upload-pages-artifact@v4`, `deploy-pages@v4`, `gitleaks-action@v2`) use mutable tags instead of pinned commit SHAs. | Pin all third-party actions to full immutable 40-char commit SHAs with version comments. |
| `DOC-01` | Low | Confirmed | `README.md:72`, `index.html:877-908` | `README.md` describes the frontend as "Vanilla ES Modules", while `index.html` loads 31 classic `<script defer>` scripts attached to `window`. | Update `README.md` to accurately describe classic `<script defer>` modules and global namespace architecture. |
