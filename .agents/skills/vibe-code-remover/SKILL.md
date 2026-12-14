---
name: vibe-code-remover
description: >-
  Use when cleaning up AI-generated bloat, detecting mocked or hardcoded data,
  breaking endless AI bug-fix loops, or refactoring code into minimal,
  production-ready implementations.
---

# Vibe Code Remover & Anti-Bloat Discipline

## Use this skill when
- Auditing a codebase to strip placeholder/mock data, dead abstractions, or overengineered AI scaffolding.
- An agent is stuck in a fix-break-fix loop on a stubborn bug.
- Reviewing a PR or feature to ensure it actually works end-to-end rather than faking results.

## Do not use this skill when
- Exploring an initial throwaway prototype where the user explicitly asked for mocked fixtures.

## Core Rules (Karpathy Discipline + Anti-Mock Gate)
1. **Think before coding**: State assumptions explicitly. If multiple interpretations exist, ask or document the chosen path before writing code.
2. **Simplicity first**: Write the minimum code that solves the problem. Do not invent speculative abstractions, unused config flags, or 500-line wrappers for a 30-line job.
3. **Surgical changes**: Touch only what the task requires. Never silently rewrite unrelated modules or formatting.
4. **No silent mocks (`mock-hunter` rule)**: Audit every visible UI metric, list, feed, and API response. Classify each as **Real**, **Hardcoded**, **Mocked**, **LLM-Generated**, or **Broken**—and eliminate all unrequested mocks before marking a feature done.
5. **Break fix loops**: If a fix fails twice, stop patching symptoms. Capture a failure fingerprint, trace the real execution path, add a negative-control test, and verify rollback safety before editing again.

See [anti-mock-and-refactor-checklist.md](references/anti-mock-and-refactor-checklist.md) for the full audit checklist.
