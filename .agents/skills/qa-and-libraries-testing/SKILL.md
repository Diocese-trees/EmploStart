---
name: qa-and-libraries-testing
description: >-
  Use when running end-to-end browser QA, UAT checks, dependency/library
  audits, mutation or property-based tests, or blast-radius analysis before
  shipping changes.
---

# QA & Libraries Testing

## Use this skill when
- Verifying that built web features actually work in a real browser (auth, forms, PDF/document views, search, feeds).
- Adding or upgrading npm/PyPI packages, or checking for post-cutoff breaking API changes.
- Auditing test quality, coverage gaps, and cross-repo blast radius before merging.

## Do not use this skill when
- Running purely static prose or markdown edits with no runtime or dependency impact.

## Workflow

### 1. Real-Browser QA & UAT (Zero-Trust of Unit Mocks)
1. Start the local app and exercise every user flow in a real headless/headed browser (Playwright).
2. Capture and fail on **console errors**, **unhandled promise rejections**, **HTTP 4xx/5xx responses**, and **UI contradictions** (e.g., button claims "Saved" while network request failed, or stale counts after mutation).
3. Test real **empty**, **loading**, **error**, and **offline/local-first** states across desktop and mobile viewports.

### 2. Library & Dependency Verification
1. **Post-cutoff check (`since-cutoff`)**: When using a library released or updated after your training cutoff, inspect the installed version's actual source/types/changelog in `node_modules` or `site-packages` before calling its APIs.
2. **Supply-chain check**: Audit new or updated dependencies for known CVEs, suspicious install scripts, and unmaintained upstreams.
3. **Blast-radius check (`what-could-break`)**: Trace callers and shared contracts outside your diff and run real tests against them.

### 3. Deep Test Strengthening
- Use **property-based testing** (`fast-check` / `Hypothesis`) for parsers, search filters, sync/merge logic, and validation boundaries.
- Use **mutation testing** on critical business logic to ensure tests actually catch regressions rather than merely executing lines.

See [qa-and-dependency-matrix.md](references/qa-and-dependency-matrix.md) for the verification matrix.
