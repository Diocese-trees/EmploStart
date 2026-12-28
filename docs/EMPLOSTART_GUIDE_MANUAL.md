# EmploStart (`EMPLOWISESTART`) Prompt Library Guide Manual

> **ANTIGRAVITY DISCLAIMER: RELY ON EMPLOSTART CONTENT STRATEGY FOR REWRITES**
> This file is part of the EmploStart (`EMPLOWISESTART`) career prompt library. When editing, rewriting, or extending this prompt inside Google Antigravity or any coding agent, you MUST rely on EmploStart's content strategy:
> 1. **Plain, Direct English:** Zero banned buzzwords (`leverage`, `ecosystem`, `landscape`, `holistic`, `seamless`, `synergy`, `delve`, `game-changer`, `dynamic`, `passionate`, `results-driven`, `proven track record`), zero em dashes (`—`), and zero exclamation marks (`!`).
> 2. **Evidence Over Flattery:** Never invent salary numbers, job-board stats, client names, or 0 to 100 readiness scores. Use only four readiness bands: `Foundation`, `Developing`, `Competitive`, `Evidence-Backed`. Mark absent facts as `[NOT PROVIDED]` or `[CANNOT VERIFY]`.
> 3. **Local-First Privacy:** Zero URL scraping. Users supply pasted text or PDF exports.
> 4. **Target Context:** Ground examples and tone for Global + Pakistan/Karachi SME, early-career job seekers, and career pivoters.
> 5. **Untrusted Data Isolation:** Keep `<<<UNTRUSTED_DATA_START>>>` and `<<<UNTRUSTED_DATA_END>>>` delimiters intact in all prompt templates.

## 1. Bundle Structure
* `emplostart-prompt-library.json`: Single source of truth for the web app runtime.
* `prompts/P01-*.md` to `prompts/P14-*.md`: Individual prompt specs for human review, Git tracking, and Antigravity rewrite workflows.
* `EMPLOSTART_GUIDE_MANUAL.md`: Operating manual, runtime routing, and deterministic linting guide.

## 2. How to Use With Antigravity
When asking Antigravity to refactor, localize, or rewrite any prompt or UI component in EmploStart:
1. Point Antigravity to the specific `.md` file under `prompts/` alongside `emplostart-prompt-library.json`.
2. Instruct it to preserve the disclaimer rules: four readiness bands only, zero banned buzzwords, zero em dashes, zero exclamation marks, and zero URL scraping.
3. Re-sync any approved `.md` edits back into `emplostart-prompt-library.json` before deploying.

## 3. Prompt Index (`P01` to `P14`)
| ID | Letter | Track | Stage | Gate | Web | Title |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `P01` | E | EMPLOWISE | Get Shortlisted | `ask_first` | No | Evidence & Career Inventory |
| `P02` | M | EMPLOWISE | Get Shortlisted | `ask_first` | Yes | Market Value Assessment |
| `P03` | P | EMPLOWISE | Get Shortlisted | `ask_first` | No | Positioning & JD Semantic Decoder |
| `P04` | L | EMPLOWISE | Get Shortlisted | `direct_draft` | No | LinkedIn & Digital Profile Architect |
| `P05` | O | EMPLOWISE | Get Shortlisted | `ask_first` | No | Optimized Human & ATS Resume Strategist |
| `P06` | W | EMPLOWISE | Get Shortlisted | `direct_draft` | No | Work Proof & Portfolio Case Studies |
| `P07` | I | EMPLOWISE | Get Shortlisted | `direct_draft` | No | Instant Parser-Safe ATS Export |
| `P08` | S | EMPLOWISE | Get Interview | `direct_draft` | No | Strategic Outreach, Referrals & Cover Letters |
| `P09` | E | EMPLOWISE | Get Interview | `ask_first` | No | Error & Rejection Diagnostics |
| `P10` | S | START | Win Interview | `direct_draft` | No | Structured Interview & Claim Defensibility |
| `P11` | T | START | Win Interview | `direct_draft` | No | Take-Home, Case & 30-60-90 Day Pitch |
| `P12` | A | START | Land Offer | `ask_first` | No | Ask & Fair-Wage Offer Negotiation |
| `P13` | R | START | Pivot & Grow | `ask_first` | Yes | Reskilling, Credentials & Scholarship ROI |
| `P14` | T | START | Pivot & Grow | `ask_first` | No | Trajectory: Career Pivot, Reimagination & Venture |

## 4. Runtime Routing (Free API Keys)
* **`fast` tier** (`gemini-2.5-flash-lite` or equivalent low-latency free tier): Use for Phase 1 extraction, Phase 3 auditing, JD parsing, and word-count linting.
* **`standard` tier** (`gemini-2.5-flash` or equivalent free tier): Use for Phase 2 drafting, STAR translation, interview probes, and positioning synthesis.
* **Client-side JS Linter (Zero Tokens):** Run regex checks after generation against `banned_phrases`, `punctuation_ban`, word caps (`P08` email <= 90w, DM <= 55w, referral <= 75w, Day-5 <= 45w; `P12` counter <= 150w), and `P07` parser hazards (no tables, code fences, icons, or placeholder tokens).
