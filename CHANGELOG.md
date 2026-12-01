# Changelog

All notable changes to EmploStart are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); this project uses
`MAJOR.MINOR.PATCH` in `package.json`.

## [Unreleased] — 2026-12-01

### Changed

- Repositioned the app as a method, not a toolbox. EmploStart is the free
  mindset and method for avoiding structural unemployment, aimed at one of four
  routes: a job, a client, a new skill or a venture of your own.
- Landing hero now defines structural unemployment and names the four routes;
  meta title and description follow.
- Step 3 is "Modules & 14 letters". The six modules carry the method and the 14
  prompts are described, labelled and announced as letters: they ask for
  evidence and end with a written next step. Buttons, placeholders, empty
  states, the AI guide, status dialog, footer, coach actions and challenge copy
  all use the same vocabulary.
- Internal identifiers are unchanged (`data-view="tools"`, `prompt:*` routes,
  `data/prompt-library.json`, `api/prompts/*.txt`), so links, tests and API
  consumers keep working.

## [Unreleased] — 2026-11-29

### Accessibility

- Every view now exposes exactly one level-one heading. The profile, tools and
  challenge views lead with a visually-hidden `<h1>`, so screen-reader users get
  a page title on every step. The start view keeps its hero `<h1>`. No visible
  design change.
- The six career-tool buttons are now a proper WAI-ARIA tablist: a
  `role="tablist"` container, `role="tab"` with `aria-controls` on each tab, and
  roving `tabindex`. Arrow, Home and End keys were already wired and still work.
  This removes the invalid `aria-selected` that plain buttons carried.
- The 30-day grid declared `role="list"` over button children (invalid); it is
  now `role="group"`, which is correct for a set of toggle buttons.
- The local-coach panel had `role="dialog"` with no accessible name; it is now
  labelled by its visible "Local coach" heading.
- The primary teal button no longer lightens on hover (white on `--teal` was
  about 3.9:1 and failed AA at its text size). Hover now darkens via
  `color-mix(--teal-deep, --navy)`, with flat `--teal-deep` as the fallback, so
  the label stays above 5:1.

### Fixed (dark mode contrast)

Three dark-mode contrast failures that a light-only look never shows:

- The inactive module tabs were navy text on a navy ground (1.04:1) — in dark
  mode tabs 02–06 were effectively blank rectangles. They now use the soft ink
  on a defined surface with a visible border; the active tab keeps its solid
  navy chip and white label.
- The "Path A / B / C" kickers and the prompt-card codes (`.library-card-top`)
  used deep teal on the midnight surface (~3.1–3.2:1). They step up to the brand
  aqua (`--d-accent`). Light mode is unchanged.

### Polish and motion

- Moving between steps now moves focus to that view's `h1` (given `tabindex="-1"`
  on demand), so keyboard and screen-reader users land inside the new content
  instead of at the top of the page. The initial load does not steal focus.
- Programmatic scrolling (view changes, opening a path, jumping to the vault)
  now respects `prefers-reduced-motion`: smooth when motion is welcome, instant
  otherwise, instead of always animating.
- The prompt search shows a plain-language empty state ("No prompt matches “x”.
  Try a broader word like interview, salary or LinkedIn.") instead of a silent
  blank list.
- Copying a prompt announces "Prompt copied to your clipboard." through a single
  polite, visually hidden status region, so the confirmation is not carried by
  the button label alone.

### Verified

- axe-core: zero violations across all four views, in light and dark, at desktop
  and mobile widths (4 views × 2 themes × 2 viewports). The three dark contrast
  fixes above are the change that closed the previously uncaught gaps.
- `npm test`: 51 passing. `generate-prompt-mirrors.mjs --check`: 14 files in
  sync. No console errors in any theme or width.
- Copy, data, engines, routing and the Non-AI offline default are unchanged.