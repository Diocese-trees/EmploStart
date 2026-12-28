# EmploStart Multi-Host Deployment Plan

**Primary Production:** https://emplostart.vercel.app/ (Vercel static + serverless `api/*.js`)  
**Static Fallback:** GitHub Pages (`.github/workflows/pages.yml` — all client-side/offline features run natively in-browser)  
**Future Targets:** Cloudflare Workers, Render, Railway

> **Note:** GitHub Pages is static-only and cannot execute Node serverless functions (`api/*.js`). On GitHub Pages, all local parsers, vault storage, ATS, Master CV, LinkedIn SMO, and offline coach features remain functional. Optional server-side AI or `/api/parse` features fall back cleanly to deterministic local mode or point to the primary Vercel/Worker API origin when CORS is configured.

---

## 1. Cloudflare Workers (Recommended Next Edge Host)

**Cost:** `$0` free tier (100k requests/day).  
**Why it fits:** EmploStart already ships `api/cloudflare-worker.js` as a zero-dependency Worker reference.

### Steps for Smooth Rollout
1. Add `wrangler.jsonc` at repo root with `assets: { directory: "." }` (excluding `api/`, `tests/`, `node_modules/`, `.git/`) and `main: "api/cloudflare-worker.js"` for `/api/*` routes.
2. Add Worker secrets via `wrangler secret put` (`GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `HF_TOKEN`, `EMPLOSTART_SERVER_AI_TOKEN`).
3. Set `EMPLOSTART_ALLOW_SERVER_AI` in `vars` (`"false"` by default until ready).
4. Deploy to a preview `*.workers.dev` URL first with `wrangler deploy --dry-run` then `wrangler deploy`.
5. Run `npm test` + smoke checks against the `*.workers.dev` URL before adding any custom domain or DNS cutover.

---

## 2. Render (Simple Static + Optional Node API Backup)

**Cost:** `$0` for Static Sites; free Node Web Services sleep when idle.

### Steps for Smooth Rollout
1. Add `render.yaml` Blueprint defining:
   - `type: web`, `runtime: static`, `staticPublishPath: .` for the frontend (zero sleep, instant CDN).
   - Optional `type: web`, `runtime: node` service if hosting `/api/*` on Render.
2. Configure headers (`Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`) matching `vercel.json`.
3. Add environment variables in Render Dashboard (never commit `.env.local`).
4. Connect the GitHub repo `Diocese-trees/EmploStart` with branch `main` (preview deploys enabled on PRs).

---

## 3. Railway (Always-On Node API Host — Optional Future Scale)

**Cost:** Trial / usage-based credit (no permanent free always-on tier).

### Steps for Smooth Rollout
1. Only adopt if serverless timeouts or background workers are needed later.
2. Add a small Node HTTP/Express wrapper (`server.mjs`) that serves static assets and mounts `api/ai.js`, `api/parse.js`, `api/convert.js`, and `api/analyze.js`.
3. Add `railway.json` specifying build/start commands and health check `/api/health`.
4. Mirror environment variables from Vercel (`EMPLOSTART_ALLOW_SERVER_AI`, provider keys, optional Supabase keys).
5. Verify `/api/health` and all 3-viewport E2E smoke checks before routing traffic.

---

## 4. Cutover & Rollback Checklist

- Keep `origin/backup/pre-alpha-fix-2026-12-27` and `origin/backup/v0.03-2026-12-28` untouched.
- Never turn on `EMPLOSTART_ALLOW_SERVER_AI=true` on a new host without rate limits or `EMPLOSTART_SERVER_AI_TOKEN`.
- Always verify headers (`CSP`, `no-store` on `/api/*`), `sw.js` offline load, and PII redaction before switching primary DNS.
