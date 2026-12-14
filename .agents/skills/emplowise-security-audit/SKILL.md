---
name: emplowise-security-audit
description: >-
  Use when vetting third-party agent skills or MCP servers, auditing backend
  code and git diffs for vulnerabilities, or checking OWASP Top 10 and agentic
  AI security controls.
---

# Emplowise Security Audit & Skill Vetting

## Use this skill when
- Installing or updating any third-party `SKILL.md`, plugin, or MCP server.
- Reviewing backend routes, auth, file uploads (PDFs/docs), social feed parsers, or git diffs for security flaws.
- Running an OWASP Top 10:2025 or Agentic AI security sweep before release.

## Do not use this skill when
- Formatting documentation or adjusting non-executable copy with no security boundary.

## Part 1: Pre-Install Skill & MCP Gatekeeper
1. **Prefer pure Markdown**: Treat any skill containing bundled shell/Python/JS scripts or binaries as untrusted until read line-by-line.
2. **Automated triage + human diff**: Run a local scanner (such as `cisco-ai-defense/skill-scanner` or `NVIDIA/SkillSpector`) if available, **and** manually inspect `SKILL.md`, `allowed-tools`, `references/`, and MCP configs. Scanners alone miss obfuscation and persuasive prompt injections.
3. **Reject hidden egress**: Never install skills that exfiltrate environment variables, `.env` files, or workspace contents to external endpoints.

## Part 2: Codebase & Diff Security Audit
Follow [security-and-owasp-checklist.md](references/security-and-owasp-checklist.md):
1. **Insecure-defaults hunt**: Look for fail-open auth, permissive CORS (`*` with credentials), hardcoded fallback secrets, missing rate limits, and unauthenticated admin/webhook routes.
2. **Refuting-verifier rule**: Before reporting a vulnerability, trace the actual call path to verify it is reachable and not already mitigated. Conversely, **never** mark an unverified external/live control (cloud WAF, IAM, DNS) as "passing"—label it `needs_validation`.
3. **Emplowise-specific attack surfaces**:
   - **PDF & document uploads**: Enforce magic-byte/MIME validation, size limits, and sandboxed parsing; block path traversal on filenames.
   - **AI solution finder**: Separate untrusted document/social-feed text from system instructions to mitigate indirect prompt injection.
   - **Social feeds & reviews**: Sanitize HTML/Markdown output to block stored XSS and validate external URLs against SSRF.
