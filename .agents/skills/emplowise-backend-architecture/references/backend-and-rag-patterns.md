# Backend, Local-First & Grounded AI Patterns

## 1. Local-First Data & Storage Boundaries
- Separate **canonical local state** (user documents, saved playbooks, offline-cached PDFs/data) from **derived indexes** (full-text search, vector embeddings, AI summaries) so derived indexes can always be rebuilt without data loss.
- Enforce explicit schema versions and reversible migrations. Never silently drop columns or mutate user documents in place without a migration path.
- Design every write endpoint and sync job to be **idempotent** (use deterministic IDs or idempotency keys).

## 2. PDFs, Playbooks, Case Studies & Evidence-First RAG
- **Chunk with provenance**: Store `source_id`, `document_type` (pdf, playbook, case_study, review, document), `page_or_section`, and `checksum` on every indexed chunk.
- **Hybrid retrieval**: Combine exact keyword/BM25 matching (for product names, error codes, and playbook titles) with semantic vector search.
- **Claim-traced AI facilitation**:
  - Return structured citations (`source_id`, `section`, `quote`) alongside any AI-facilitated recommendation.
  - If retrieval confidence is low or no matching document exists, state what is missing rather than synthesizing ungrounded advice.

## 3. Media, Reviews & Live Social Feed Ingestion
- Validate and sanitize all external payloads (social feeds, embedded video metadata, user reviews) at the ingestion boundary before persistence.
- Isolate external feed polling/webhooks behind circuit breakers, exponential backoff, and per-source rate limits so upstream API outages never degrade Emplowise's local-first core.
- Never block page render or core API routes on live third-party social API calls; serve from cached/indexed local state and refresh asynchronously.
