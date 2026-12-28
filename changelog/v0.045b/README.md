# EmploStart v0.045b Release Log

- **Version:** `v0.045b`
- **Date:** 2026-12-28
- **Branch:** `feat/v0.045b-alpha45-port` (base `backup/pre-v0.045b-2026-12-28`)

## Non-Technical Summary
- Ported the **Alpha v4.5** UI/UX overhaul with a full-bleed Splash screen, 12 rotating hero hooks, 6-card swipeable onboarding deck, and Finish Profile flow.
- Added the 3D-flip executive Profile Business Card with zero-default expandable graphs, 6 flair business-card Career Tools, thumbnail Resources with fullscreen `Download` + `TL;DR` viewer, and 8 clean Video series tiles.
- Wired the new Helping Hand live chatroom to EmploStart's hardened serverless AI proxy (`/api/ai`) instead of an unhardened Express server, keeping all `v0.03` privacy and security fixes intact.
- Unified inline SVG icon stroke weight (`1.75`) and updated offline Service Worker precaching.

## Technical Record
- Copied `index.html`, `css/v4-shell.css`, `js/emplobot-v4.js` from Alpha `v4.5` inspection package.
- Preserved all `v0.03` backend/security files: `api/ai.js`, `js/profile-ingestor.js`, `js/vault-crypto.js`, `js/auth-sync.js`, `js/pilot-v1.js`, `js/ai-router.js`, `js/ai-grounding.js`, `docs/openapi-sync-v1.yaml`, SHA-pinned `.github/workflows/*.yml`, and `tests/stress-demo.test.mjs`.
- Updated `js/emplobot-v4.js`: redirected `/api/emplobot` calls to `/api/ai`; standardized `makeFlatIcon` `stroke-width` to `1.75`.
- Updated `sw.js`: added `./css/v4-shell.css` and `./js/emplobot-v4.js` to `PRECACHE_URLS`; bumped `CACHE_NAME` to `emplostart-offline-v2026-12-28-v0.045b`.

## Polish Update (Splash, Collapsible Sidebar & E2E Selectors)
- Removed duplicate `logo-emplostart-mark.svg` on `#splash-screen` (`index.html`), keeping one theme-aware EmploStart lockup with a `680ms` settle animation (`180ms` delay).
- Added collapsible desktop sidebar toggle (`#v4-sidebar-collapse-btn`, `236px` → `64px` icon rail, persisted in `localStorage`).
- Updated `tests/e2e-smoke.mjs` for `v0.045b` selectors (`#splash-enter`, `data-v4-route`, `#v4-sidebar-collapse-btn`, `#chat-tbd-form`).
- Verified `npm test`: **108 / 108 PASS**.
