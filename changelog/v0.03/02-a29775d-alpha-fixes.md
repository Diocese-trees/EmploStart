# Commit `a29775d` — Alpha Readiness Fixes & Demo Stress Suite

- **Commit SHA:** `a29775d`
- **Message:** `fix(alpha): resolve BB-01..BB-07, IA-01..IA-06, DOC-01 and add demo stress tests`
- **Scope:** 28 files changed, 808 insertions(+), 49 deletions(-)

## Non-Technical Summary
- Fixed file-upload privacy so CVs and LinkedIn PDFs stay in your browser by default.
- Locked down server AI keys, upgraded Gemini to a supported model, and strengthened local vault handling.
- Added automatic Supabase login token refresh, four-band LinkedIn readiness output, flat no-blur CSS, complete offline caching, pinned CI actions, and a stress test suite with demo files.

## Technical Record
- **Phase 1:** `BB-01 / IA-01` (`js/profile-ingestor.js`, `privacy.html`, `SELF_HOSTING.md`, `README.md`), `IA-02` (`api/ai.js`), `BB-03` (`api/ai.js`, `js/ai-router.js`, `js/ai-grounding.js`, `supabase/migrations/20261214_0001_emplostart_phase1.sql`).
- **Phase 2:** `BB-02 / IA-03` (`js/vault-crypto.js`, `js/auth-sync.js`, `privacy.html`, `README.md`), `IA-04` (`js/auth-sync.js`).
- **Phase 3:** `BB-04` (`js/pilot-v1.js`), `BB-07` (`css/app.css`), `BB-06` (`api/analyze.js`, `js/ai-grounding.js`).
- **Phase 4:** `BB-05` (`sw.js`), `IA-05` (`docs/openapi-sync-v1.yaml`), `IA-06` (`.github/workflows/ci.yml`, `pages.yml`, `secret-scan.yml`), `DOC-01` (`README.md`).
- **Tests Added:** `tests/fixtures/demo/{sample-cv.txt,sample-portfolio.csv,sample-linkedin-bio.txt,sample-instagram-bio.txt}`, `tests/stress-demo.test.mjs`, `tests/phase4-contracts.test.mjs`, plus regression assertions in `tests/vercel-api.test.mjs`, `tests/phase1-auth-crypto.test.mjs`, and `tests/phase3-pilot.test.mjs`.
- **Verification:** `npm test` **108 / 108 PASS**, `e2e-smoke.mjs` **PASS**, `generate-prompt-mirrors.mjs --check` **PASS (14 files)**.
