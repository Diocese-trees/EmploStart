---
trigger: glob
globs:
  - "src/**/*"
  - "server/**/*"
  - "api/**/*"
  - "app/**/*"
  - "tests/**/*"
---

# Emplowise Engineering & Security Floor (Antigravity)

- **No silent mocks**: Every displayed list, PDF/playbook item, review, or social feed entry must come from real persisted/fetched state or an explicit empty/error state.
- **Boundary validation**: Validate all file uploads (PDFs/docs), external URLs (videos/social feeds), and auth/ownership checks at the API boundary.
- **Post-cutoff library check**: Inspect installed `.d.ts` / `.pyi` / source files before calling newly added or updated package APIs.
- **Motion QA**: Prefer `transform`/`opacity`, support `prefers-reduced-motion: reduce`, and inspect rendered browser frames before approving animations.
