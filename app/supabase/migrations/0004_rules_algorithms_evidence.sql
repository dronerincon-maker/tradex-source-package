-- Adapted from the Prop Oracle Complete Build Vault (2026-07-29) for Clerk auth:
-- auth.uid() -> app.current_actor_id(), auth.users -> app.users. See 0000_clerk_identity.sql.
begin;

create table app.firms (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null,
  official_domain text,
  status text not null default 'pending'
    check (status in ('pending', 'supported', 'paused', 'retired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table app.firm_rule_snapshots (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references app.firms(id) on delete cascade,
  source_version_id uuid not null references app.source_versions(id) on delete restrict,
  account_type text not null,
  phase text not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'superseded', 'rejected')),
  effective_from timestamptz not null,
  effective_to timestamptz,
  timezone text not null,
  currency text,
  approved_by uuid references app.users(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (firm_id, account_type, phase, effective_from),
  check (effective_to is null or effective_to > effective_from),
  check ((status = 'approved' and approved_by is not null and approved_at is not null) or status <> 'approved')
);

create table app.firm_rules (
  id uuid primary key default gen_random_uuid(),
  snapshot_id uuid not null references app.firm_rule_snapshots(id) on delete cascade,
  rule_key text not null check (rule_key ~ '^[a-z0-9]+(?:[._-][a-z0-9]+)*$'),
  name text not null,
  rule_type text not null
    check (rule_type in ('lower_limit', 'upper_limit', 'range', 'boolean', 'schedule', 'ratio', 'text')),
  value_numeric numeric,
  value_numeric_secondary numeric,
  value_boolean boolean,
  value_text text,
  unit text,
  "window" text,
  instrument_scope text[] not null default '{}'::text[],
  locator text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (snapshot_id, rule_key),
  check (
    (rule_type in ('lower_limit', 'upper_limit', 'ratio') and value_numeric is not null)
    or (rule_type = 'range' and value_numeric is not null and value_numeric_secondary is not null)
    or (rule_type = 'boolean' and value_boolean is not null)
    or (rule_type in ('schedule', 'text') and value_text is not null)
  )
);

create table app.algorithms (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null,
  status text not null default 'unverified_candidate'
    check (status in ('unverified_candidate', 'verification', 'approved', 'active', 'paused', 'retired', 'roadmap', 'rejected')),
  customer_visible boolean not null default false,
  instrument_scope text[] not null default '{}'::text[],
  description text,
  owner_user_id uuid references app.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status not in ('unverified_candidate', 'roadmap', 'rejected') or customer_visible = false)
);

create table app.algorithm_versions (
  id uuid primary key default gen_random_uuid(),
  algorithm_id uuid not null references app.algorithms(id) on delete cascade,
  version_label text not null,
  status text not null default 'pending'
    check (status in ('pending', 'verification', 'approved', 'active', 'paused', 'retired', 'rejected')),
  source_version_id uuid references app.source_versions(id) on delete restrict,
  artifact_sha256 text check (artifact_sha256 ~ '^[0-9a-f]{64}$'),
  repository_commit text,
  build_reference text,
  valid_from timestamptz,
  valid_to timestamptz,
  approved_by uuid references app.users(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (algorithm_id, version_label),
  check (valid_to is null or valid_from is null or valid_to > valid_from),
  check ((status in ('approved', 'active') and source_version_id is not null and artifact_sha256 is not null and approved_by is not null and approved_at is not null) or status not in ('approved', 'active'))
);

create table app.evidence_packages (
  id uuid primary key default gen_random_uuid(),
  algorithm_version_id uuid not null references app.algorithm_versions(id) on delete restrict,
  source_version_id uuid not null references app.source_versions(id) on delete restrict,
  package_version text not null,
  status text not null default 'pending'
    check (status in ('pending', 'verification', 'approved', 'rejected', 'superseded')),
  package_sha256 text not null check (package_sha256 ~ '^[0-9a-f]{64}$'),
  data_vendor text not null,
  dataset_name text not null,
  dataset_version text not null,
  dataset_sha256 text not null check (dataset_sha256 ~ '^[0-9a-f]{64}$'),
  period_start date not null,
  period_end date not null,
  timezone text not null,
  session_definition text not null,
  commission_model text not null,
  slippage_model text not null,
  fill_model text not null,
  parameter_manifest jsonb not null,
  exclusions jsonb not null default '[]'::jsonb,
  limitations text[] not null,
  synthetic boolean not null default false,
  approved_by uuid references app.users(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (algorithm_version_id, package_version),
  check (period_end >= period_start),
  check ((status = 'approved' and approved_by is not null and approved_at is not null and synthetic = false) or status <> 'approved')
);

create table app.evidence_metrics (
  id uuid primary key default gen_random_uuid(),
  evidence_package_id uuid not null references app.evidence_packages(id) on delete cascade,
  metric_key text not null check (metric_key ~ '^[a-z0-9]+(?:[._-][a-z0-9]+)*$'),
  metric_value numeric not null,
  unit text not null,
  sample_size integer check (sample_size >= 0),
  calculation_method text not null,
  confidence_interval_low numeric,
  confidence_interval_high numeric,
  created_at timestamptz not null default now(),
  unique (evidence_package_id, metric_key),
  check (
    confidence_interval_low is null
    or confidence_interval_high is null
    or confidence_interval_high >= confidence_interval_low
  )
);

create trigger firms_set_updated_at
before update on app.firms
for each row execute function app.set_updated_at();

create trigger algorithms_set_updated_at
before update on app.algorithms
for each row execute function app.set_updated_at();

create or replace function app.guard_approved_evidence_mutation()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if old.status = 'superseded' and to_jsonb(new) is distinct from to_jsonb(old) then
    raise exception 'Superseded evidence packages are immutable'
      using errcode = '55000';
  end if;
  if old.status = 'approved' then
    if new.status not in ('approved', 'superseded', 'rejected') then
      raise exception 'Approved evidence may only remain approved, be superseded, or be rejected'
        using errcode = '55000';
    end if;
    if (to_jsonb(new) - 'status') is distinct from (to_jsonb(old) - 'status') then
      raise exception 'Approved evidence contents are immutable; create a new package'
        using errcode = '55000';
    end if;
  end if;
  return new;
end;
$$;

create trigger evidence_packages_guard_mutation
before update on app.evidence_packages
for each row execute function app.guard_approved_evidence_mutation();

commit;
