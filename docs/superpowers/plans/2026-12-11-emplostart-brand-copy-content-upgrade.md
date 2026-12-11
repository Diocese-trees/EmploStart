# EmploStart Brand Kit, Copywriting & Content Writing Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement remaining tasks (`Task 3` to `Task 5`) step-by-step. Checkboxes mark completed work (`[x]`) vs queued work (`[ ]`).

**Goal:** Pair the completed 2026 Emplowise Brand Kit visual workspace shell on `Diocese-trees/EmploStart` with the official **EmploStart Copywriting Playbook and Five Content Pillars** (**Empathy, Self-Reflection, Absurdism, Self-Belief, Energy**), rewriting all landing, module, coach, persona, challenge, and prompt-library copy into a **Playful, Non-Corporate, Motivational, Inspirational** British-English voice enforced by an automated QA gate.

**Architecture:** Preserve EmploStart's local-first vanilla ES2017+ architecture, `EmploStartEngines` / `EmplowiseToolkit` / `EmploStartVault` contracts, DOM IDs (`#tab-*`, `#panel-*`, `#library`), and `data-nav` route hooks. Layer the Playbook voice and five-pillar content strategy cleanly on top of the upgraded `.platform-shell` and Light / Obsidian Dark / AMOLED visual tokens without breaking existing engines or test assertions.

**Tech Stack:** Static HTML5, Vanilla CSS Custom Properties (`Outfit` + `Plus Jakarta Sans` `.woff2`), Vanilla JavaScript (`ES2017+`), JSON content stores (`data/*.json`), Node.js native test runner (`node --test`).

**Canonical Playbook & Visual References:**
- **Brand Kit & Tokens:** `Emplowise-Website-Phase-I/deliverables/emplowise-manual/01-emplowise-brand-kit.md` & `build/brand-tokens.css`
- **Visual Assets:** Isometric 30-degree hexagon SVG mark (`#031D40` / `#FFFFFF` + `#15986C` wedge, zero taglines)
- **Copywriting Playbook & Content Pillars:** Provided in session (`Playful, Non-Corporate, Motivational, Inspirational`; Five Pillars: *Empathy*, *Self-Reflection*, *Absurdism*, *Self-Belief*, *Energy*)

---

## Global Guardrails (Brand Kit + Copywriting Playbook)

1. **Visual Brand Lock:** `Outfit` (`600`, `700`) display + `Plus Jakarta Sans` (`400`, `500`, `600`) body + `SFMono-Regular` monospace. Three-polarity zero-line surface system: **Light** (`#FAFAF8`, `#FFFFFF`, `#F2F5F3`), **Obsidian Dark** (`#090E0C`, `#101714`), and **True AMOLED** (`#000000`, `#040806` with `#34D399` emerald accents). Zero cobalt/navy washes, zero gradients, zero drop shadows, zero logo taglines.
2. **Five Content Pillars & Voice Balance:** Every public heading, module hook, persona tip, and coach response maps to at least one pillar (**Empathy, Self-Reflection, Absurdism, Self-Belief, Energy**) using the balanced **Playful + Non-Corporate + Motivational + Inspirational** tone.
3. **Editorial & Anti-Slop Lock:**
   - **British English Always:** `organise`, `prioritise`, `optimisation`, `analyser`, `practise` (verb), `practice` (noun), `colour`, `centre`.
   - **Zero Punctuation Crutches:** `0` em dashes (`—`) and `0` exclamation marks (`!`) in all public-facing copy.
   - **12-Word Buzzword Blacklist:** Never use *leverage*, *ecosystem*, *landscape*, *holistic*, *seamless*, *synergy*, *delve*, *game-changer*, *dynamic*, *passionate*, *results-driven*, or *proven track record* in EmploStart UI or coach copy. *(Current audit caught `passionate` in `index.html:376` placeholder and casual idioms/US spelling `-er` in `ATS Resume Analyzer`.)*
4. **Honest Product Disclosures & Readiness Bands:** Explicitly state that EmploStart is permanently free, requires no account, keeps candidate records in this browser (`EmploStart does not collect data.`), never scrapes LinkedIn, and activates AI only when explicitly toggled on. Use only the four locked readiness bands (**Foundation, Developing, Competitive, Evidence-Backed**) with zero invented salaries or placement odds.
5. **Clean Bridge to Emplowise:** Route employer/SME HR enquiries naturally to `hello@emplowise.com` or `https://diocese-trees.github.io/Emplowise-Website-Phase-I/free-hr-audit/` without turning EmploStart into a sales funnel.
6. **Code & Test Invariants:** Keep `window.EmploStartEngines`, `window.EmplowiseToolkit`, `window.EmploStartVault`, and `window.Emplowise.theme` contracts intact; zero `innerHTML` or inline event handlers; intake/vault bundle under `18 KB` gzip; compiled prompts under `20 KB` with escaping; `14` `api/prompts/*.txt` mirrors cleanly synced.

---

## Completed Foundation (Verified Locally — 51/51 Tests Passing)

### Task 1: Typography (`Outfit` + `Plus Jakarta Sans`) & Updated Hexagon Vector/Raster Logos `[DONE]`

- [x] Replaced `Montserrat` with self-hosted `assets/fonts/outfit-latin.woff2` (`Outfit` 600/700) + `Plus Jakarta Sans` (400/500/600) in `css/fonts.css`.
- [x] Replaced all EmploStart primary, reverse, mark, favicon, and `.png`/`.webp`/`.ico` assets under `assets/img/` and root `favicon.*` with the `#031D40` / `#FFFFFF` + `#15986C` hexagon SVGs (zero taglines).
- [x] Updated `AGENTS.md` and `tests/check-guided-app.mjs` asset/hex assertions.

### Task 2: Brand Kit Polarity Tokens (`Light / Obsidian / AMOLED`), Collapsible Shell & Visual Previews `[DONE]`

- [x] Migrated `css/tokens.css`, `css/theme.css`, and `js/theme.js` to Light (`#FAFAF8`), Obsidian Dark (`#090E0C`), and AMOLED Black (`#000000` + `data-amoled="1"`), removing all cobalt-navy, gradient, and glow shadow tokens.
- [x] Upgraded `index.html` and `css/app.css` into `.platform-shell` with a collapsible `252px`/`76px` desktop sidebar (`.app-rail`), quick tool links (`01`–`06` + `14`), two-column `.hero-showcase` with Four Outcome Routes SVG visual panel, and ordered mobile header/step bar (`HEADER_Y: 0`, `RAIL_Y: 152`, `MOBILE_OVERFLOW: False`).
- [x] Added crisp inline SVG icons (`PERSONA_ICONS`) via `createElementNS` in `js/guided-app.js` `renderPersonas()`.

---

## Queued Execution Tasks (Copywriting Playbook & Content Strategy Rollout)

### Task 3: Playbook Copywriting & Six-Module Pillar Alignment in `index.html` and `README.md`

**Files:**
- Modify: `index.html:7-557`
- Modify: `README.md:1-202`

**Exact Pillar & Copy Mapping:**

- [ ] **Step 1: Upgrade Hero Banner, Privacy Notice, and Path Empty States (`index.html:7-245`)**
  - `<title>` & `<meta name="description">`: Replace ambiguous `"14 letters"` with `"14 evidence-led prompts"`; set British spelling throughout.
  - **Hero Section (`#view-start`):**
    - Eyebrow: `EMPLOWISE × START`
    - H1 (`Self-Belief + Empathy`): `Job hunting is weird enough without paywalls in the way.` *(or concise playbook headline pairing playful wit with direct action)*
    - Lede (`Section 5A`): `"Job hunting has enough awkward hurdles without paywalls and forty-field sign-up forms getting in your way. EmploStart gives you six free, browser-based tools to sharpen your CV, practise tough interviews, and turn your real work into proof employers respect."`
    - Mode / Privacy Line (`Section 5B`): `"Your career draft belongs to you, not an ad network. Everything you type stays right inside your own browser, with no account required and zero tracking cookies following you around the internet."`
  - **Persona Gate & Paths A/B/C (`#view-profile`):**
    - Path C / Story empty hint (`Section 5C`): `"Not sure where to start. Paste even a messy list of things you built, fixed, or organised this year. We will help you shape it into clear evidence one step at a time."`
    - Replace remaining `"14 letters"` UI references (`#rail`, step buttons, quick links, `#guide-ai`) with **`14 guided prompts`** / **`14 career prompts (EMPLOWISE × START)`**, preserving `id="library"` and `data-nav="library"`.

- [ ] **Step 2: Apply Section 3 Pillar-to-Product Headlines & Hooks Across All 6 Modules (`index.html:247-438`)**
  - Update `.rail-quick-btn`, `.quick-links`, `.module-tab`, and `#panel-*` `h2` + `.panel-note` copy:
    1. **01 · Career Pivot Planner (`#panel-pivot` — Self-Reflection + Self-Belief):**
       `Change lanes without starting from zero.` / `Map what already transfers from your past work into your next move. No invented pay figures, no false promises.`
    2. **02 · Career Reimagination Lab (`#panel-reimagine` — Absurdism + Energy):**
       `Careers rarely move in straight lines.` / `Test bold second acts and stress-test new paths before you leap.`
    3. **03 · Market Assessment (`#panel-market` — Empathy + Self-Reflection):**
       `Decode the job post before you apply.` / `Separate real business needs from wish-list filler and plan how to verify fair pay locally.`
    4. **04 · ATS Resume Analyser (`#panel-ats` — Absurdism + Energy):**
       *(Change label from `ATS Analyzer` to British **`ATS Resume Analyser`** across sidebar, chip, tab, and `h2` while keeping `#tab-ats` and `#panel-ats` IDs intact)*
       `Stop losing to a formatting glitch.` / `See what a resume parser actually reads and export a clean file that survives screening.`
    5. **05 · Interview Prep (`#panel-interview` — Self-Belief + Energy):**
       `Practise the hard questions before the room gets quiet.` / `Score your answers on real evidence, not nervous guesswork.`
    6. **06 · Profile Builder (`#panel-profile` — Self-Reflection + Self-Belief):**
       `Sound like a real human worth hiring.` / `Turn scattered duties into clear case studies and a headline recruiters remember.` *(Fix line 376 placeholder: remove banned word `passionate` -> e.g. `"Operations lead moving into product with three shipped process rebuilds."`)*
  - Rename `"14 letters"` workbench UI controls (`Copy the letter` -> `Copy prompt`, `Search letters` -> `Search prompts`, heading `Fourteen guided prompts, one per move.`).

- [ ] **Step 3: Align Challenge Intro, Readiness Bands, Emplowise Bridge & `README.md` (`index.html:440-557`, `README.md`)**
  - Confirm `#dash-bands` & `.pledge` cite the four locked readiness bands (**Foundation, Developing, Competitive, Evidence-Backed**) cleanly.
  - Upgrade `#pledge-heading`, `.site-footer`, `#status-dialog`, and `#consent-dialog` with plain Playful/Non-Corporate copy and clean B2B routing (`hello@emplowise.com` and `https://diocese-trees.github.io/Emplowise-Website-Phase-I/free-hr-audit/`).
  - Update `README.md` to reflect the 2026 Brand Kit, Playbook voice, British spelling, zero em dashes, and five content pillars.

- [ ] **Step 4: Run Guided App, Intake & Engine Tests**
  ```bash
  node --test tests/check-guided-app.mjs tests/check-intake-engine.mjs tests/engines.test.mjs
  ```
  Expected: `0` failures; all tab, dialog, and route contracts green.

---

### Task 4: Five-Pillar Content Writing Across Personas, Local Coach, Toolkit & 30-Day Challenge

**Files:**
- Modify: `js/personas.js:1-59`
- Modify: `data/coach-knowledge.json:1-135`
- Modify: `data/challenge-30.json`
- Modify: `data/toolkit.json:1-105`

**Content Engineering Details:**

- [ ] **Step 1: Rewrite `js/personas.js` in Playful, Non-Corporate, Pillar-Backed Voice**
  - Preserve exact `key` values (`stuck_employee`, `student`, `founder`, `women_career`, `beginner_ai_brand`).
  - Refine `tone`, `tip`, and `firstStep` across the five audiences using **Empathy**, **Self-Reflection**, **Absurdism**, **Self-Belief**, and **Energy** (e.g., *Student / grad*: `"You do not need a grand title to prove your worth. Coursework, a messy project you rescued, or a spreadsheet that saved an hour is real evidence."`; *New to AI*: `"AI is a thinking partner, not a miracle wand. Open the 30-second guide, run one guided prompt with your real facts, and delete anything that sounds like a robot."`). Ensure British spelling (`organise`, `practise`) and zero banned words or exclamation marks.

- [ ] **Step 2: Upgrade `data/coach-knowledge.json` Replies with Playbook Voice**
  - Keep all `id`, `triggers`, and routable `action.target` values (`story`, `quiz`, `challenge:*`, `guide:ai`, `prompt:P*`, `tool:*`, `status`, `vault`, `pledge`) unchanged so `tests/check-guided-app.mjs` stays green.
  - Replace `"letter"` labels/replies with `"guided prompt"` / `"prompt"` (e.g., `Try guided prompt P04`).
  - Infuse dry **Absurdism** and **Empathy** where relevant (`cv_ats`, `stuck_job`, `student_proof`, `ai_basics`) while staying crisp, practical, and multi-vendor/multi-role (`Gemini, ChatGPT or Claude`).

- [ ] **Step 3: Standardise `data/challenge-30.json` and `data/toolkit.json` to British English & Five Pillars**
  - In `data/challenge-30.json`: inspect all 30 day titles, summaries, tasks, and 150 persona tips for US spelling (`analyze`, `organize`, `practice` as verb), em dashes, exclamation marks, or banned words; replace `"letter"` wording cleanly with `"guided prompt"` while keeping `day`, `week`, `action.target`, and persona keys untouched.
  - In `data/toolkit.json`: align copy to British English (`practise`, `emphasise`, `optimise`, `analyser`), replace ambiguous jargon, and ensure line `78` handles headline hygiene without using banned adjectives loosely (check `tests/check-brand-and-copy.mjs` exemptions or reword line 78 cleanly as `"avoid empty buzzwords and vague personality adjectives"`).

- [ ] **Step 4: Run Challenge, Guided-App & Engine Suites**
  ```bash
  node --test tests/check-challenge-30.mjs tests/check-guided-app.mjs tests/engines.test.mjs
  ```
  Expected: PASS (`30` unique days, all `150` persona tips valid, zero invented pay ranges).

---

### Task 5: Prompt Library Editorial Polish (`P01`–`P14`), Mirror Sync & Automated Playbook QA Gate

**Files:**
- Modify: `data/prompt-library.json:1-627`
- Regenerate: `api/prompts/P01.txt` through `api/prompts/P14.txt` (`npm run mirrors`)
- Create: `tests/check-brand-and-copy.mjs`

**Execution Steps:**

- [ ] **Step 1: Upgrade `data/prompt-library.json` Summaries & Standard Copy**
  - Polish `P01`–`P14` `summary` hooks and `template_standard` wording into energetic, plain-English directives aligned with the Five Content Pillars and British spelling (`organise`, `prioritise`, `summarise`, `practise`, `emphasise`).
  - Preserve every `check-prompt-library.mjs` invariant strictly: `EMPLOWISESTART` letter order, `P07` `direct_draft`, `P02` & `P13` `requires_web_fallback: true`, `P10` `structure, specificity, ownership, reflection` + `1 to 5`, `P11` `learn`/`contribute`/`own`, `P14` `pivot`/`venture`, `<candidate_data>`/`<target_jd>` escaping, zero leaked tokens, and `<= 20 KB` compiled size.

- [ ] **Step 2: Regenerate & Verify `api/prompts/*.txt` Mirrors**
  ```bash
  npm run mirrors
  node tools/generate-prompt-mirrors.mjs --check
  ```
  Expected: `Wrote 14 prompt mirrors to api/prompts/` and `Prompt mirrors OK (14 files)`.

- [ ] **Step 3: Create `tests/check-brand-and-copy.mjs` Automated Brand + Playbook QA Gate**
  Write automated assertions validating:
  1. **Brand Kit Typography & Polarity:** `css/fonts.css` loads `Outfit` + `Plus Jakarta Sans` (no `Montserrat`); `css/tokens.css` & `css/theme.css` declare `#065f46`, `#047857`, `#090e0c`, `#000000`, `data-amoled="1"` and forbid `#081b3e`, `#050f26`, `--grad-`, `--glow-aqua`.
  2. **Vector Logo & Favicon Hygiene:** Every SVG mark referenced in `index.html` exists and contains zero taglines.
  3. **Playbook Anti-Slop Editorial Gate:** Visible text in `index.html`, `js/personas.js`, `data/coach-knowledge.json`, `data/toolkit.json`, `data/challenge-30.json`, and `data/prompt-library.json` contains **zero em dashes (`—`)**, **zero exclamation marks (`!`)**, and **zero banned buzzwords** (`leverage`, `ecosystem`, `landscape`, `holistic`, `seamless`, `synergy`, `delve`, `game-changer`, `dynamic`, `passionate`, `results-driven`, `proven track record`).

- [ ] **Step 4: Run Full Test Suite & Visual Verification Across All Polarities**
  ```bash
  npm test
  ```
  Expected: `0` failures across all suites (`engines.test.mjs`, `check-challenge-30.mjs`, `check-guided-app.mjs`, `check-intake-engine.mjs`, `check-prompt-library.mjs`, `check-brand-and-copy.mjs`). Verify Light, Obsidian Dark, and AMOLED Black views in headless Chrome (`1440x900` and `390x844`) with zero console errors, then commit & push to `Diocese-trees/EmploStart` when approved.
