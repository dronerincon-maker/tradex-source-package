-- Adapted from the Prop Oracle Complete Build Vault (2026-07-29) for Clerk auth:
-- auth.uid() -> app.current_actor_id(), auth.users -> app.users. See 0000_clerk_identity.sql.
begin;

create table app.accounts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references app.tenants(id) on delete cascade,
  owner_user_id uuid not null references app.users(id) on delete cascade,
  firm_id uuid references app.firms(id) on delete set null,
  external_reference_hash text,
  account_type text,
  phase text,
  status text not null default 'active'
    check (status in ('pending', 'active', 'paused', 'closed')),
  consent_scope text[] not null default '{}'::text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (tenant_id, external_reference_hash)
);

create table app.account_snapshots (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references app.accounts(id) on delete cascade,
  tenant_id uuid not null references app.tenants(id) on delete cascade,
  captured_at timestamptz not null,
  received_at timestamptz not null default now(),
  source_type text not null
    check (source_type in ('customer_entered', 'file_import', 'authorized_integration', 'synthetic')),
  source_reference text,
  source_sha256 text check (source_sha256 ~ '^[0-9a-f]{64}$'),
  currency text,
  balance numeric,
  equity numeric,
  daily_pnl numeric,
  trailing_drawdown_level numeric,
  open_positions_count integer check (open_positions_count >= 0),
  values jsonb not null default '{}'::jsonb,
  synthetic boolean not null default false,
  created_at timestamptz not null default now()
);

create table app.conversations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references app.tenants(id) on delete cascade,
  user_id uuid not null references app.users(id) on delete cascade,
  title text,
  status text not null default 'active' check (status in ('active', 'closed', 'deleted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table app.oracle_answers (
  id uuid primary key default gen_random_uuid(),
  trace_id uuid not null unique,
  tenant_id uuid not null references app.tenants(id) on delete cascade,
  user_id uuid not null references app.users(id) on delete cascade,
  conversation_id uuid references app.conversations(id) on delete set null,
  mode text not null check (mode in ('CSM', 'RULES', 'EDUCATION', 'ADVISORY')),
  question text not null,
  question_sha256 text not null check (question_sha256 ~ '^[0-9a-f]{64}$'),
  status text not null check (status in ('supported', 'limited', 'abstained', 'refused', 'error')),
  answer_text text not null,
  structured_answer jsonb not null,
  model_provider text not null,
  model_name text not null,
  model_request_id text,
  prompt_version text not null,
  retrieval_version text not null,
  latency_ms integer check (latency_ms >= 0),
  created_at timestamptz not null default now()
);

create table app.answer_citations (
  id uuid primary key default gen_random_uuid(),
  answer_id uuid not null references app.oracle_answers(id) on delete cascade,
  source_chunk_id uuid not null references app.source_chunks(id) on delete restrict,
  citation_id text not null,
  claim_indexes integer[] not null default '{}'::integer[],
  created_at timestamptz not null default now(),
  unique (answer_id, citation_id)
);

create table app.answer_calculations (
  id uuid primary key default gen_random_uuid(),
  answer_id uuid not null references app.oracle_answers(id) on delete cascade,
  calculator_name text not null,
  calculator_version text not null,
  formula text not null,
  inputs jsonb not null,
  result jsonb not null,
  input_source_ids uuid[] not null default '{}'::uuid[],
  created_at timestamptz not null default now()
);

create table app.feedback (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references app.tenants(id) on delete cascade,
  answer_id uuid not null references app.oracle_answers(id) on delete cascade,
  user_id uuid not null references app.users(id) on delete cascade,
  rating text not null check (rating in ('helpful', 'not_helpful', 'incorrect', 'outdated', 'unsafe')),
  comment text,
  escalated boolean not null default false,
  created_at timestamptz not null default now(),
  unique (answer_id, user_id)
);

create table app.support_actions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references app.tenants(id) on delete cascade,
  requested_by uuid not null references app.users(id) on delete restrict,
  answer_id uuid references app.oracle_answers(id) on delete set null,
  action_type text not null check (action_type in ('open_support_case', 'request_source_review', 'request_onboarding_help', 'request_access_review')),
  status text not null default 'pending_confirmation'
    check (status in ('pending_confirmation', 'confirmed', 'executing', 'succeeded', 'failed', 'expired', 'cancelled')),
  preview text not null,
  parameters jsonb not null,
  payload_sha256 text not null check (payload_sha256 ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  confirmed_at timestamptz,
  executed_at timestamptz,
  external_reference text,
  result jsonb,
  created_at timestamptz not null default now()
);

create table app.audit_events (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  trace_id uuid,
  tenant_id uuid references app.tenants(id) on delete set null,
  actor_user_id uuid references app.users(id) on delete set null,
  actor_type text not null check (actor_type in ('user', 'staff', 'service', 'system')),
  event_type text not null,
  subject_type text,
  subject_id text,
  request_sha256 text check (request_sha256 is null or request_sha256 ~ '^[0-9a-f]{64}$'),
  event_data jsonb not null default '{}'::jsonb,
  previous_event_hash text check (previous_event_hash is null or previous_event_hash ~ '^[0-9a-f]{64}$'),
  event_hash text not null check (event_hash ~ '^[0-9a-f]{64}$')
);

create table app.incidents (
  id uuid primary key default gen_random_uuid(),
  severity text not null check (severity in ('SEV1', 'SEV2', 'SEV3', 'SEV4')),
  status text not null check (status in ('open', 'mitigated', 'resolved', 'closed')),
  category text not null,
  title text not null,
  description text not null,
  owner_user_id uuid references app.users(id) on delete set null,
  source_version_id uuid references app.source_versions(id) on delete set null,
  release_id uuid,
  detected_at timestamptz not null,
  mitigated_at timestamptz,
  resolved_at timestamptz,
  root_cause text,
  corrective_actions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table app.releases (
  id uuid primary key default gen_random_uuid(),
  version text not null unique,
  environment text not null check (environment in ('development', 'staging', 'production')),
  status text not null check (status in ('draft', 'evaluating', 'approved', 'deployed', 'rolled_back', 'rejected')),
  application_commit text not null,
  prompt_version text not null,
  retrieval_version text not null,
  model_name text not null,
  embedding_model text not null,
  source_manifest_sha256 text not null check (source_manifest_sha256 ~ '^[0-9a-f]{64}$'),
  approved_by_product uuid references app.users(id) on delete set null,
  approved_by_engineering uuid references app.users(id) on delete set null,
  approved_by_compliance uuid references app.users(id) on delete set null,
  approved_by_support uuid references app.users(id) on delete set null,
  approved_at timestamptz,
  deployed_at timestamptz,
  rollback_of_release_id uuid references app.releases(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table app.incidents
  add constraint incidents_release_fk
  foreign key (release_id) references app.releases(id) on delete set null;

create table app.eval_cases (
  id uuid primary key default gen_random_uuid(),
  case_key text not null unique,
  category text not null,
  mode text not null check (mode in ('CSM', 'RULES', 'EDUCATION', 'ADVISORY')),
  input jsonb not null,
  expected jsonb not null,
  critical boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table app.eval_runs (
  id uuid primary key default gen_random_uuid(),
  release_id uuid references app.releases(id) on delete set null,
  status text not null check (status in ('queued', 'running', 'passed', 'failed', 'cancelled')),
  suite_version text not null,
  total_cases integer not null default 0 check (total_cases >= 0),
  passed_cases integer not null default 0 check (passed_cases >= 0),
  failed_cases integer not null default 0 check (failed_cases >= 0),
  critical_failures integer not null default 0 check (critical_failures >= 0),
  started_at timestamptz,
  finished_at timestamptz,
  summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table app.eval_results (
  id uuid primary key default gen_random_uuid(),
  eval_run_id uuid not null references app.eval_runs(id) on delete cascade,
  eval_case_id uuid not null references app.eval_cases(id) on delete restrict,
  passed boolean not null,
  score numeric,
  grader_version text not null,
  output jsonb,
  failure_reason text,
  created_at timestamptz not null default now(),
  unique (eval_run_id, eval_case_id)
);

create table app.idempotency_records (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references app.tenants(id) on delete cascade,
  user_id uuid not null references app.users(id) on delete cascade,
  endpoint text not null,
  idempotency_key text not null,
  request_sha256 text not null check (request_sha256 ~ '^[0-9a-f]{64}$'),
  response_status integer,
  response_body jsonb,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (tenant_id, user_id, endpoint, idempotency_key)
);

create trigger accounts_set_updated_at
before update on app.accounts
for each row execute function app.set_updated_at();

create trigger conversations_set_updated_at
before update on app.conversations
for each row execute function app.set_updated_at();

create trigger incidents_set_updated_at
before update on app.incidents
for each row execute function app.set_updated_at();

create trigger eval_cases_set_updated_at
before update on app.eval_cases
for each row execute function app.set_updated_at();

create trigger audit_events_append_only_update
before update on app.audit_events
for each row execute function app.prevent_update_delete();

create trigger audit_events_append_only_delete
before delete on app.audit_events
for each row execute function app.prevent_update_delete();

create trigger oracle_answers_append_only_update
before update on app.oracle_answers
for each row execute function app.prevent_update_delete();

create trigger oracle_answers_append_only_delete
before delete on app.oracle_answers
for each row execute function app.prevent_update_delete();

commit;

