# Anti-Mock, De-Bloat & Production Audit Checklist

## 1. Mock & Placeholder Hunt
- [ ] Search for static arrays, `TODO`, `FIXME`, `dummy`, `sample`, `lorem`, `fake`, and hardcoded timestamps/counts in UI components and API handlers.
- [ ] Confirm every dashboard card, search result, PDF/playbook list, review, and feed item is backed by real persisted data or an explicit empty state.
- [ ] Verify error states surface real failures instead of silently falling back to fake success data.

## 2. Structural De-Bloating
- [ ] Delete unused files, dead feature flags, orphaned helper functions, and duplicate type definitions.
- [ ] Collapse single-use wrapper classes/hooks that add indirection without clarity.
- [ ] Keep functions focused and readable; prefer explicit data flow over "magic" global state or implicit side effects.

## 3. Breaking AI Fix Loops
When an issue repeats across 2+ attempts:
1. **Freeze edits** and record the exact failing input, stack trace, and environment state (failure fingerprint).
2. **Prove the real path**: Log or inspect the actual runtime values at entry and exit—do not guess from reading code alone.
3. **Check negative controls**: Verify a known-good case still passes and a known-bad case fails for the right reason.

## 4. Production Readiness Sweep
- [ ] Confirm auth/RLS checks enforce ownership on every private endpoint and document route.
- [ ] Confirm webhooks and background jobs verify signatures and handle duplicate deliveries idempotently.
- [ ] Confirm no secrets, API keys, or debug dumps leak into client bundles or logs.
