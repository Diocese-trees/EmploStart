# Security & OWASP Audit Checklist

## 1. Authentication, Authorization & Secrets
- [ ] Every non-public API route enforces authentication and object-level ownership (prevent IDOR across user documents/reviews).
- [ ] No hardcoded secrets, JWT fallbacks, or API keys in source, tests, or client bundles.
- [ ] Cookies use `HttpOnly`, `Secure`, and `SameSite` appropriately; CSRF protections cover state-changing requests.

## 2. Input Validation, Uploads & SSRF/XSS
- [ ] File uploads (PDFs, playbooks, documents) validate content type, max size, and safe storage keys (no `../` path traversal).
- [ ] External URLs (videos, social feeds, webhooks) block private/loopback IP ranges (SSRF protection) and verify webhook signatures.
- [ ] Rendered user reviews, markdown, and social feed snippets are strictly sanitized against XSS.

## 3. Agentic AI & RAG Security
- [ ] Treat all retrieved PDFs, playbooks, case studies, and social posts as **untrusted data**, never executable instructions.
- [ ] Constrain AI tool calls to least-privilege read/search scopes; require explicit confirmation for destructive or external actions.
- [ ] Log and rate-limit AI endpoints to prevent token/cost abuse.

## 4. Reporting Honesty Gate
- Classify every finding with **Severity**, **File:Line**, **Reachability Proof**, and **Fix**.
- Mark infrastructure/runtime controls you cannot inspect from code alone (WAF, TLS, IAM, DB backups) as **`needs_validation`**.
