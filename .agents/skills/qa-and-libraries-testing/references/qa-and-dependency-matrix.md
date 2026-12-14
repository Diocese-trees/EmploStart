# QA & Library Testing Matrix

## 1. End-to-End Browser UAT Triage (P0–P3)
- **P0 (Blocker)**: Auth bypass, data loss, crash/white screen, broken primary user journey, unhandled 500 on core route.
- **P1 (Critical)**: Form submission fails silently, broken search/PDF viewer, console error breaking interaction, severe mobile overflow blocking controls.
- **P2 (Major)**: Stale cache after edit, missing loading/error feedback, keyboard trap or missing focus indicator.
- **P3 (Minor)**: Non-blocking visual misalignment or copy polish.

## 2. Dependency & Library Audit Checklist
- [ ] Verify installed package version matches lockfile (`package-lock.json`, `pnpm-lock.yaml`, `uv.lock`, `poetry.lock`).
- [ ] Read local `.d.ts` / `.pyi` / source signatures for any API changed since training cutoff—never guess new method names or options.
- [ ] Check `scripts` (`postinstall`, `prepare`) in newly added npm packages and run `npm audit` / `pip-audit` / OSV checks.
- [ ] Verify graceful degradation if an external SDK or social feed endpoint times out or returns 429/5xx.

## 3. High-Value Test Targets for Emplowise
- **Document & PDF Pipeline**: Corrupt/empty PDFs, oversized uploads, duplicate filenames, special characters, and citation index integrity.
- **Local-First Persistence**: Reload persistence, offline reads, conflict/retry behavior when reconnecting.
- **AI Solution Finder**: Empty-index behavior, low-confidence fallback, prompt-injection resilience on ingested user/external content.
- **Reviews, Videos & Social Feeds**: Pagination, malformed external embeds, XSS sanitization on user-submitted/fetched text.
