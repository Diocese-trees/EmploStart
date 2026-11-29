# Changelog

All notable changes to EmploStart are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); this project uses
`MAJOR.MINOR.PATCH` in `package.json`.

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

### Verified

- axe-core: zero violations across all four views and the dialogs, coach, open
  paths and prompt workbench, in light and dark, at desktop and mobile widths.
- `npm test`: 51 passing. `generate-prompt-mirrors.mjs --check`: 14 files in
  sync. No console errors.
- Copy, data, engines, routing and the Non-AI offline default are unchanged.