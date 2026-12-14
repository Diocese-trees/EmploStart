# EmploStart

A permanently free, web-native local career platform by **Emplowise** (`https://emplowise.vercel.app`), live at **`https://emplostart.vercel.app`**. Built around the core principle **"The job market is the problem, you are not."**, EmploStart helps candidates fix their LinkedIn profile and career readiness inside their browser with zero accounts, zero tracking ads, and explicit local privacy: **Emplowise does not collect your data.** Standalone Desktop and Native Mobile applications are planned in future.

## Five-Tab Platform & Fixed Bottom Navigation

A single viewport-locked bottom navigation bar (`.bottom-nav`) keeps all five core destinations one tap away across mobile, tablet, and desktop screens, opening with a guided onboarding survey right after the splash reveal.

1. **Profile Dashboard (`#view-profile`)**
   Unlocks after a quick persona + guided survey (or importing a CV, Portfolio or LinkedIn text) and organizes your career workspace into four quadrants:
   - **Who You Are:** Active persona and candidate stage.
   - **What You Do:** Parsed roles, skills, tools and verified evidence.
   - **Who You Want To Be:** Target direction editor and goal state.
   - **What You Need To Do:** Four Readiness Bands (**Foundation, Developing, Competitive, Evidence-Backed**) with prioritised next steps and **Direct Local** or **AI (TBD)** guidance.
   - Includes **Official Profile Links** (`LinkedIn`, `Portfolio`, `GitHub / Work`) and a three-way local Data Processor (`.docx`/`.txt`/`.md` upload, 12-tap guided check, and 300-word reality check).

2. **Career Tools (`#view-tools`)**
   Six deterministic local engines with visual dashboards, direct `.docx`/`.txt`/`.md` upload inputs (`ATS Analyser` and `Profile Builder`), and the **EMPLOWISE × START** 14-prompt compiler:
   - `01 · Career Pivot Planner` (`js/engines/pivot.js`)
   - `02 · Career Reimagination Lab` (`js/engines/reimagine.js`)
   - `03 · Market Assessment & Fair-Wage Readiness` (`js/engines/market.js`)
   - `04 · ATS Resume Analyser` (`js/engines/ats.js`)
   - `05 · Interview Prep` (`js/engines/interview.js`)
   - `06 · Profile Builder` (`js/engines/profile.js`)

3. **Resources & Reads (`#view-resources`)**
   Curated library backed by `data/resources.json` and `data/challenge-30.json`:
   - **Playbooks:** Five Content Pillars guide, ATS survival guide and Three-Link Proof Kit.
   - **Content & Pillar Blogs:** Short, focused essays mapped to **Empathy, Self-Reflection, Absurdism, Self-Belief, and Energy**.
   - **Book Recommendations:** Concise practical book reads with local bookmarks.
   - **30-Day Action Plan:** Interactive four-week sprint stored locally in `emplostart_vault_v2`.

4. **Bite-Size Videos (`#view-videos` · TBD)**
   Under construction (`TBD` bold notification active). Displays the nine planned short lessons (*Mindset, Resilience, Planning, AI Agent for Job Search, Resume Writing, Cover Letter Writing, Job Hunting, Profile Upskill, Career Pivot*) with direct bridges to live tools.

5. **Mentor & AI Chat (`#view-chat` · TBD)**
   Under construction (`TBD` bold notification active). Previews planned profile-aware AI and live mentor chat with instant fallback to the **Offline Local Guide** (`data/coach-knowledge.json`).

## Bottom Taper Pages & Platform Specs

- **Privacy Guarantee:** Emplowise does not collect your data; `Shared PC` session mode wipes local traces on tab close.
- **Contact:** Minimal official contact directory (`hello@emplowise.com`, GitHub repo, Free HR Audit bridge).
- **How You Can Help EmploStart:** Contributor and mentor onboarding notes.
- **Beta Testing:** Zero-telemetry local build diagnostic copy tool and planned Desktop & Mobile Native roadmap.

## Brand Kit 2026 & Theme System

- **Typography:** Self-hosted `Outfit` (`600`, `700`) display + `Plus Jakarta Sans` (`400`, `500`, `600`) body (`css/fonts.css`).
- **Instant Tri-Theme Polarity:** Light (`#FAFAF8`), Obsidian Dark (`#090E0C`), and True AMOLED (`#000000`) with `#065F46` / `#34D399` Forest & Emerald accents and single-frame instant switching.
- **Production Deployment:** Hosted on Vercel (`https://emplostart.vercel.app`) with automated link continuity back to Emplowise (`https://emplowise.vercel.app`).

## Run Locally & Verify

```bash
npm run serve      # python3 -m http.server 8080
npm test           # 56 deterministic checks (engines, challenge, guided app, intake, prompt mirrors, brand & copy QA)
npm run mirrors    # Regenerate api/prompts/P01.txt - P14.txt from JSON
```
