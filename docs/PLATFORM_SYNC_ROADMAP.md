# EmploStart Cross-Platform Synchronicity Roadmap ($0 Open-Source Core)

All three platforms consume the exact same headless engines (`js/engines/*`, `js/pilot-v1.js`, `js/profile-ingestor.js`, `js/ai-grounding.js`) and sync contract (`docs/openapi-sync-v1.yaml`).

| Platform | Status | Runtime & Storage | Pilot v1 Modules | Locked IP Boundary |
| :--- | :--- | :--- | :--- | :--- |
| **Web & Offline PWA** | LIVE | Browser IndexedDB (AES-GCM) + Service Worker (`sw.js`) + Optional `$0` Supabase / Localhost SQLite | ATS, Master CV, LinkedIn SMO, Content Pillars, Content Types | Bite-size videos, datasets & research remain in `Emplowise-Private-IP` |
| **Desktop (Tauri v2)** | NEXT | Lightweight Rust WebView wrapping exact Web UI + local SQLite + offline Ollama (`~8 MB`) | 100% parity with Web PWA | Same private IP boundary |
| **Android App** | TBD | Capacitor / TWA sharing the identical UI & `@emplostart/core` sync contract | 100% parity with Web PWA | Same private IP boundary |
