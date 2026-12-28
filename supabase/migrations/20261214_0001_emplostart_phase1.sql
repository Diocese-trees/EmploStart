-- EmploStart Phase 1: $0 Supabase Free Tier Schema with strict Row-Level Security (RLS)
-- Compatible with PostgreSQL 15+ on Supabase Free Tier

create extension if not exists pgcrypto;

create table if not exists public.candidate_vaults (
  user_id uuid primary key references auth.users(id) on delete cascade,
  vault_json jsonb not null default '{}'::jsonb,
  readiness_band text not null default 'Foundation',
  updated_at timestamptz not null default now()
);

create table if not exists public.candidate_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  doc_kind text not null check (doc_kind in ('resume_pdf', 'resume_docx', 'portfolio_csv', 'linkedin_pdf')),
  file_name text not null,
  extracted_schema jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.pilot_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  module_key text not null check (module_key in ('ats', 'master_cv', 'linkedin_smo', 'linkedin_pillars', 'linkedin_types')),
  input_summary jsonb not null default '{}'::jsonb,
  output_json jsonb not null default '{}'::jsonb,
  ai_mode text not null default 'deterministic' check (ai_mode in ('deterministic', 'groq_free', 'openrouter_free', 'hf_free', 'gemini_free', 'ollama_local')),
  created_at timestamptz not null default now()
);

alter table public.candidate_vaults enable row level security;
alter table public.candidate_documents enable row level security;
alter table public.pilot_runs enable row level security;

create policy "Users manage own candidate vault"
  on public.candidate_vaults for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own candidate documents"
  on public.candidate_documents for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own pilot runs"
  on public.pilot_runs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
