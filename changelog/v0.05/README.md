# EmploStart v0.05 Release Log (Flat No-Blur)

- **Version:** `v0.05`
- **Date:** 2026-12-29
- **Selected Look:** **Flat (No Blur — strict Brand Kit 2026)** (`backdrop-filter` stripped across `01`, `05`, `07` CSS modules)
- **Rollback Backup:** `backup/pre-v0.05-2026-12-29` (`eb83a35`)

## Summary
- Added `data/emplobot-offline.json` (5-intent offline Emplobot matcher dataset, precached in `sw.js`).
- Added `css/v005-overhaul.css` (all 7 `v0.05` CSS modules with `backdrop-filter` removed for Brand Kit 2026 flat/no-blur compliance).
- Added `js/v005/*.js` (all 7 clean DOM-safe JS modules: zero `innerHTML`, zero inline handlers, zero external URLs).
- Updated `sw.js` (`CACHE_NAME = 'emplostart-offline-v2026-12-29-v0.05'`).
