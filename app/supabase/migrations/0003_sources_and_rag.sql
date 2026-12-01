-- Adapted from the Prop Oracle Complete Build Vault (2026-07-29) for Clerk auth:
-- auth.uid() -> app.current_actor_id(), auth.users -> app.users. See 0000_clerk_identity.sql.
begin;

create table app.source_documents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references app.tenants(id) on delete cascade,
  canonical_key text not null,
  title text not null,
  domain text not null
    check (domain in ('product', 'support', 'onboarding', 'firm_rules', 'algorithm', 'evidence', 'compliance', 'education', 'customer')),
  authority text not null
    check (authority in ('primary', 'secondary', 'customer_supplied', 'synthetic')),
  sensitivity text not null
    check (sensitivity in ('public', 'internal', 'confidential', 'customer', 'restricted')),
  owner_user_id uuid references app.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (tenant_id, canonical_key)
);

create table app.source_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references app.source_documents(id) on delete cascade,
  version_label text not null,
  status text not null default 'pending'
    check (status in ('pending', 'in_review', 'approved', 'rejected', 'superseded')),
  source_url text,
  storage_bucket text,
  storage_path text,
  media_type text not null,
  content_sha256 text not null check (content_sha256 ~ '^[0-9a-f]{64}$'),
  extracted_text_sha256 text check (extracted_text_sha256 ~ '^[0-9a-f]{64}$'),
  effective_from timestamptz,
  effective_to timestamptz,
  review_by timestamptz,
  approved_at timestamptz,
  approved_by uuid references app.users(id) on delete set null,
  supersedes_version_id uuid references app.source_versions(id) on delete set null,
  allowed_modes text[] not null default array['CSM', 'RULES', 'EDUCATION']::text[],
  customer_visible boolean not null default false,
  critical boolean not null default false,
  synthetic boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid references app.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (document_id, version_label),
  unique (document_id, content_sha256),
  check (effective_to is null or effective_from is null or effective_to > effective_from),
  check (review_by is null or effective_from is null or review_by > effective_from),
  check (
    (status = 'approved' and approved_at is not null and approved_by is not null)
    or status <> 'approved'
  ),
  check (cardinality(allowed_modes) > 0),
  check (allowed_modes <@ array['CSM', 'RULES', 'EDUCATION', 'ADVISORY']::text[])
);

create table app.source_approvals (
  id uuid primary key default gen_random_uuid(),
  source_version_id uuid not null references app.source_versions(id) on delete cascade,
  decision text not null check (decision in ('approve', 'reject', 'request_changes', 'supersede')),
  reviewer_user_id uuid not null references app.users(id) on delete restrict,
  review_role text not null check (review_role in ('product', 'research', 'compliance', 'support', 'engineering')),
  rationale text not null,
  created_at timestamptz not null default now()
);

CREATE OR REPLACE FUNCTION app.build_chunk_fts(p_heading_path text[], p_content text)
 RETURNS tsvector
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'pg_catalog'
AS $function$
  select setweight(to_tsvector('english'::regconfig, coalesce(array_to_string(p_heading_path, ' '), '')), 'A')
      || setweight(to_tsvector('english'::regconfig, p_content), 'B');
$function$
;

create table app.source_chunks (
  id uuid primary key default gen_random_uuid(),
  source_version_id uuid not null references app.source_versions(id) on delete cascade,
  tenant_id uuid references app.tenants(id) on delete cascade,
  chunk_index integer not null check (chunk_index >= 0),
  citation_id text not null unique,
  heading_path text[] not null default '{}'::text[],
  locator text not null,
  content text not null check (length(content) between 1 and 24000),
  token_count integer check (token_count > 0),
  metadata jsonb not null default '{}'::jsonb,
  embedding_model text not null,
  embedding_dimensions integer not null check (embedding_dimensions = 1536),
  embedding extensions.vector(1536) not null,
  fts tsvector generated always as (
    app.build_chunk_fts(heading_path, content)
  ) stored,
  created_at timestamptz not null default now(),
  unique (source_version_id, chunk_index)
);

create table app.ingestion_jobs (
  id uuid primary key default gen_random_uuid(),
  source_version_id uuid not null references app.source_versions(id) on delete cascade,
  status text not null default 'queued'
    check (status in ('queued', 'running', 'succeeded', 'failed', 'cancelled')),
  requested_by uuid references app.users(id) on delete set null,
  started_at timestamptz,
  finished_at timestamptz,
  chunk_count integer check (chunk_count >= 0),
  embedding_model text,
  embedding_dimensions integer,
  parser_version text,
  error_code text,
  error_message text,
  created_at timestamptz not null default now(),
  check (finished_at is null or started_at is null or finished_at >= started_at)
);

create or replace function app.guard_source_version_mutation()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if old.status in ('approved', 'superseded') then
    if old.status = 'superseded' and new.status <> 'superseded' then
      raise exception 'Superseded source versions cannot return to another status'
        using errcode = '55000';
    end if;
    if old.status = 'approved' and new.status not in ('approved', 'superseded', 'rejected') then
      raise exception 'Approved source versions may only remain approved, be superseded, or be rejected'
        using errcode = '55000';
    end if;
    if new.document_id is distinct from old.document_id
      or new.version_label is distinct from old.version_label
      or new.source_url is distinct from old.source_url
      or new.storage_bucket is distinct from old.storage_bucket
      or new.storage_path is distinct from old.storage_path
      or new.media_type is distinct from old.media_type
      or new.content_sha256 is distinct from old.content_sha256
      or new.extracted_text_sha256 is distinct from old.extracted_text_sha256
      or new.effective_from is distinct from old.effective_from
      or new.allowed_modes is distinct from old.allowed_modes
      or new.critical is distinct from old.critical
      or new.synthetic is distinct from old.synthetic
      or new.metadata is distinct from old.metadata then
      raise exception 'Approved or superseded source versions are immutable; create a new version'
        using errcode = '55000';
    end if;
  end if;
  return new;
end;
$$;

create trigger source_documents_set_updated_at
before update on app.source_documents
for each row execute function app.set_updated_at();

create trigger source_versions_guard_mutation
before update on app.source_versions
for each row execute function app.guard_source_version_mutation();

create trigger source_approvals_append_only_update
before update on app.source_approvals
for each row execute function app.prevent_update_delete();

create trigger source_approvals_append_only_delete
before delete on app.source_approvals
for each row execute function app.prevent_update_delete();

commit;
