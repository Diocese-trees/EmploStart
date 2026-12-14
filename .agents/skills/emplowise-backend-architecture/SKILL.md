---
name: emplowise-backend-architecture
description: >-
  Use when designing, building, or debugging backend APIs, local-first storage,
  document/PDF/playbook indexing, or AI solution-finder workflows for Emplowise.
---

# Emplowise Backend Architecture & SDLC

## Use this skill when
- Designing or implementing backend endpoints, database schemas, migrations, or local-first data pipelines.
- Building Emplowise's core content & AI solution-finder features (PDFs, playbooks, data, case studies, documents, reviews, videos, and social feed ingestion).
- Debugging backend failures, race conditions, or integration bugs.

## Do not use this skill when
- Making pure visual/CSS styling tweaks with no backend, state, or data-contract changes.

## Workflow: Spec -> Test -> Build -> Verify

### 1. Interrogate & Plan Before Coding
1. **Surface assumptions first**: Identify ambiguous requirements, external dependencies, and failure modes before writing code (inspired by `grill-me` and `superpowers` brainstorming).
2. **Isolate work**: Use dedicated feature branches or git worktrees. **Never** commit directly to `main`, and **never** run automated cleanup/delete commands over uncommitted work.
3. **Bite-sized plan**: Break changes into small, testable vertical slices (schema -> service/contract -> API/worker -> integration test).

### 2. RED-GREEN-REFACTOR Discipline
1. Write a failing test that proves the requirement or reproduces the bug **first**.
2. Implement the minimal backend logic to make the test pass.
3. Refactor only after tests are green, keeping interfaces explicit and predictable.

### 3. Emplowise Local-First & AI Solution-Finder Rules
Follow [backend-and-rag-patterns.md](references/backend-and-rag-patterns.md):
- **Local-first primacy**: Core browsing, reading, and search over PDFs, playbooks, case studies, and user documents must work cleanly from local storage/cache without requiring a live AI call.
- **AI as grounded facilitator**: AI answers must retrieve and cite exact Emplowise source chunks (hybrid keyword + semantic search) with claim-tracing—never fabricate playbook steps or case-study metrics.
- **Ingestion & feed resilience**: Treat PDF parsing, video metadata, and social-media feed ingestion as idempotent, schema-validated, rate-limited background jobs with explicit retry and dead-letter handling.
