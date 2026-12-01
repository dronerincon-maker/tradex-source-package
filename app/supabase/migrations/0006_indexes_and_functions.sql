-- Adapted from the Prop Oracle Complete Build Vault (2026-07-29) for Clerk auth:
-- auth.uid() -> app.current_actor_id(), auth.users -> app.users. See 0000_clerk_identity.sql.
begin;

create index tenant_memberships_user_active_idx
  on app.tenant_memberships (user_id, tenant_id)
  where status = 'active';

create index entitlements_user_status_idx
  on app.entitlements (tenant_id, user_id, status, starts_at, ends_at);

create index source_documents_tenant_domain_idx
  on app.source_documents (tenant_id, domain, sensitivity);

create index source_versions_document_status_idx
  on app.source_versions (document_id, status, effective_from, effective_to, review_by);

create index source_versions_review_idx
  on app.source_versions (review_by)
  where status = 'approved' and critical = true;

create index source_chunks_version_idx
  on app.source_chunks (source_version_id, chunk_index);

create index source_chunks_tenant_idx
  on app.source_chunks (tenant_id);

create index source_chunks_fts_idx
  on app.source_chunks using gin (fts);

create index source_chunks_embedding_hnsw_idx
  on app.source_chunks using hnsw (embedding extensions.vector_cosine_ops);

create index firm_rule_snapshots_lookup_idx
  on app.firm_rule_snapshots (firm_id, account_type, phase, status, effective_from desc);

create index firm_rules_snapshot_key_idx
  on app.firm_rules (snapshot_id, rule_key);

create index algorithms_status_idx
  on app.algorithms (status, customer_visible);

create index algorithm_versions_status_idx
  on app.algorithm_versions (algorithm_id, status, valid_from desc);

create index evidence_packages_status_idx
  on app.evidence_packages (algorithm_version_id, status, period_end desc);

create index accounts_owner_idx
  on app.accounts (tenant_id, owner_user_id, status);

create index account_snapshots_recent_idx
  on app.account_snapshots (account_id, captured_at desc);

create index oracle_answers_user_created_idx
  on app.oracle_answers (tenant_id, user_id, created_at desc);

create index audit_events_tenant_time_idx
  on app.audit_events (tenant_id, occurred_at desc, id desc);

create index audit_events_trace_idx
  on app.audit_events (trace_id)
  where trace_id is not null;

create index incidents_open_idx
  on app.incidents (severity, detected_at desc)
  where status in ('open', 'mitigated');

create index idempotency_expiry_idx
  on app.idempotency_records (expires_at);

create or replace function app.is_tenant_member(p_tenant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, app
as $$
  select exists (
    select 1
    from app.tenant_memberships m
    where m.tenant_id = p_tenant_id
      and m.user_id = app.current_actor_id()
      and m.status = 'active'
  );
$$;

create or replace function app.has_tenant_role(p_tenant_id uuid, p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, app
as $$
  select exists (
    select 1
    from app.tenant_memberships m
    where m.tenant_id = p_tenant_id
      and m.user_id = app.current_actor_id()
      and m.status = 'active'
      and m.role = any (p_roles)
  );
$$;

create or replace function app.has_any_role(p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, app
as $$
  select exists (
    select 1
    from app.tenant_memberships m
    where m.user_id = app.current_actor_id()
      and m.status = 'active'
      and m.role = any (p_roles)
  );
$$;

create or replace function app.can_manage_sources()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, app
as $$
  select app.has_any_role(array['researcher', 'compliance', 'admin', 'owner']::text[]);
$$;

create or replace function app.can_read_source_version(p_source_version_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, app
as $$
  select exists (
    select 1
    from app.source_versions sv
    join app.source_documents sd on sd.id = sv.document_id
    where sv.id = p_source_version_id
      and (
        app.can_manage_sources()
        or (
          sv.status = 'approved'
          and sv.customer_visible = true
          and sv.approved_at is not null
          and (sv.effective_from is null or sv.effective_from <= now())
          and (sv.effective_to is null or sv.effective_to > now())
          and (
            sd.tenant_id is null
            or app.is_tenant_member(sd.tenant_id)
          )
          and (
            sd.sensitivity <> 'customer'
            or sd.owner_user_id = app.current_actor_id()
            or app.has_tenant_role(sd.tenant_id, array['support', 'admin', 'owner']::text[])
          )
        )
      )
  );
$$;

revoke all on function app.is_tenant_member(uuid) from public;
revoke all on function app.has_tenant_role(uuid, text[]) from public;
revoke all on function app.has_any_role(text[]) from public;
revoke all on function app.can_manage_sources() from public;
revoke all on function app.can_read_source_version(uuid) from public;

grant execute on function app.is_tenant_member(uuid) to authenticated, service_role;
grant execute on function app.has_tenant_role(uuid, text[]) to authenticated, service_role;
grant execute on function app.has_any_role(text[]) to authenticated, service_role;
grant execute on function app.can_manage_sources() to authenticated, service_role;
grant execute on function app.can_read_source_version(uuid) to authenticated, service_role;

create or replace function app.hybrid_search(
  p_tenant_id uuid,
  p_query_text text,
  p_query_embedding extensions.vector(1536),
  p_mode text,
  p_match_count integer default 12,
  p_domain text default null,
  p_require_fresh boolean default true,
  p_include_synthetic boolean default false,
  p_full_text_weight double precision default 1.0,
  p_semantic_weight double precision default 1.0,
  p_rrf_k integer default 50
)
returns table (
  source_chunk_id uuid,
  source_version_id uuid,
  citation_id text,
  title text,
  domain text,
  authority text,
  sensitivity text,
  locator text,
  heading_path text[],
  content text,
  source_url text,
  effective_from timestamptz,
  effective_to timestamptz,
  review_by timestamptz,
  critical boolean,
  synthetic boolean,
  full_text_rank bigint,
  semantic_rank bigint,
  rrf_score double precision,
  cosine_similarity double precision
)
language sql
stable
security invoker
set search_path = pg_catalog, app, extensions
as $$
  with eligible as materialized (
    select
      sc.id as source_chunk_id,
      sc.source_version_id,
      sc.citation_id,
      sc.locator,
      sc.heading_path,
      sc.content,
      sc.fts,
      sc.embedding,
      sd.title,
      sd.domain,
      sd.authority,
      sd.sensitivity,
      sv.source_url,
      sv.effective_from,
      sv.effective_to,
      sv.review_by,
      sv.critical,
      sv.synthetic
    from app.source_chunks sc
    join app.source_versions sv on sv.id = sc.source_version_id
    join app.source_documents sd on sd.id = sv.document_id
    where app.is_tenant_member(p_tenant_id)
      and sv.status = 'approved'
      and sv.customer_visible = true
      and sv.approved_at is not null
      and p_mode = any (sv.allowed_modes)
      and (sd.tenant_id is null or sd.tenant_id = p_tenant_id)
      and (p_domain is null or sd.domain = p_domain)
      and (sv.effective_from is null or sv.effective_from <= now())
      and (sv.effective_to is null or sv.effective_to > now())
      and (not p_require_fresh or sv.review_by is null or sv.review_by > now())
      and (
        sv.synthetic = false
        or (
          p_include_synthetic = true
          and app.has_tenant_role(p_tenant_id, array['researcher', 'admin', 'owner']::text[])
        )
      )
      and (
        sd.sensitivity <> 'customer'
        or sd.owner_user_id = app.current_actor_id()
        or app.has_tenant_role(p_tenant_id, array['support', 'admin', 'owner']::text[])
      )
  ),
  full_text as (
    select
      e.source_chunk_id,
      row_number() over (
        order by ts_rank_cd(e.fts, websearch_to_tsquery('english', p_query_text)) desc, e.source_chunk_id
      ) as rank_ix
    from eligible e
    where e.fts @@ websearch_to_tsquery('english', p_query_text)
    order by rank_ix
    limit least(greatest(p_match_count, 1), 30) * 3
  ),
  semantic as (
    select
      e.source_chunk_id,
      row_number() over (
        order by e.embedding <=> p_query_embedding, e.source_chunk_id
      ) as rank_ix,
      1 - (e.embedding <=> p_query_embedding) as similarity
    from eligible e
    order by e.embedding <=> p_query_embedding, e.source_chunk_id
    limit least(greatest(p_match_count, 1), 30) * 3
  ),
  fused as (
    select
      coalesce(ft.source_chunk_id, sm.source_chunk_id) as source_chunk_id,
      ft.rank_ix as full_text_rank,
      sm.rank_ix as semantic_rank,
      sm.similarity,
      coalesce(1.0 / (greatest(p_rrf_k, 1) + ft.rank_ix), 0.0) * p_full_text_weight
        + coalesce(1.0 / (greatest(p_rrf_k, 1) + sm.rank_ix), 0.0) * p_semantic_weight
        as score
    from full_text ft
    full outer join semantic sm on sm.source_chunk_id = ft.source_chunk_id
  )
  select
    e.source_chunk_id,
    e.source_version_id,
    e.citation_id,
    e.title,
    e.domain,
    e.authority,
    e.sensitivity,
    e.locator,
    e.heading_path,
    e.content,
    e.source_url,
    e.effective_from,
    e.effective_to,
    e.review_by,
    e.critical,
    e.synthetic,
    f.full_text_rank,
    f.semantic_rank,
    f.score,
    f.similarity
  from fused f
  join eligible e on e.source_chunk_id = f.source_chunk_id
  order by f.score desc, f.similarity desc nulls last, e.source_chunk_id
  limit least(greatest(p_match_count, 1), 30);
$$;

revoke all on function app.hybrid_search(uuid, text, extensions.vector, text, integer, text, boolean, boolean, double precision, double precision, integer) from public;
grant execute on function app.hybrid_search(uuid, text, extensions.vector, text, integer, text, boolean, boolean, double precision, double precision, integer) to authenticated, service_role;

create or replace function app.get_current_firm_rules(
  p_tenant_id uuid,
  p_firm_slug text,
  p_account_type text,
  p_phase text,
  p_require_fresh boolean default true
)
returns table (
  snapshot_id uuid,
  source_version_id uuid,
  firm_slug text,
  firm_name text,
  account_type text,
  phase text,
  effective_from timestamptz,
  effective_to timestamptz,
  review_by timestamptz,
  timezone text,
  currency text,
  rule_key text,
  rule_name text,
  rule_type text,
  value_numeric numeric,
  value_numeric_secondary numeric,
  value_boolean boolean,
  value_text text,
  unit text,
  rule_window text,
  instrument_scope text[],
  locator text,
  rule_metadata jsonb
)
language sql
stable
security invoker
set search_path = pg_catalog, app
as $$
  select
    frs.id,
    frs.source_version_id,
    f.slug,
    f.name,
    frs.account_type,
    frs.phase,
    frs.effective_from,
    frs.effective_to,
    sv.review_by,
    frs.timezone,
    frs.currency,
    fr.rule_key,
    fr.name,
    fr.rule_type,
    fr.value_numeric,
    fr.value_numeric_secondary,
    fr.value_boolean,
    fr.value_text,
    fr.unit,
    fr.window,
    fr.instrument_scope,
    fr.locator,
    fr.metadata
  from app.firm_rule_snapshots frs
  join app.firms f on f.id = frs.firm_id
  join app.firm_rules fr on fr.snapshot_id = frs.id
  join app.source_versions sv on sv.id = frs.source_version_id
  where app.is_tenant_member(p_tenant_id)
    and f.slug = p_firm_slug
    and frs.account_type = p_account_type
    and frs.phase = p_phase
    and frs.status = 'approved'
    and sv.status = 'approved'
    and sv.customer_visible = true
    and frs.effective_from <= now()
    and (frs.effective_to is null or frs.effective_to > now())
    and (not p_require_fresh or sv.review_by is null or sv.review_by > now())
  order by fr.rule_key;
$$;

revoke all on function app.get_current_firm_rules(uuid, text, text, text, boolean) from public;
grant execute on function app.get_current_firm_rules(uuid, text, text, text, boolean) to authenticated, service_role;

create or replace function app.distance_to_lower_limit(
  p_current_value numeric,
  p_lower_limit numeric,
  p_unit text
)
returns jsonb
language sql
immutable
strict
set search_path = pg_catalog
as $$
  select jsonb_build_object(
    'name', 'distance_to_lower_limit',
    'calculator_version', '1.0.0',
    'formula', 'current_value - lower_limit',
    'inputs', jsonb_build_object(
      'current_value', p_current_value,
      'lower_limit', p_lower_limit,
      'unit', p_unit
    ),
    'result', p_current_value - p_lower_limit,
    'unit', p_unit,
    'state', case when p_current_value - p_lower_limit >= 0 then 'within_limit' else 'breached' end
  );
$$;

create or replace function app.distance_to_upper_limit(
  p_current_value numeric,
  p_upper_limit numeric,
  p_unit text
)
returns jsonb
language sql
immutable
strict
set search_path = pg_catalog
as $$
  select jsonb_build_object(
    'name', 'distance_to_upper_limit',
    'calculator_version', '1.0.0',
    'formula', 'upper_limit - current_value',
    'inputs', jsonb_build_object(
      'current_value', p_current_value,
      'upper_limit', p_upper_limit,
      'unit', p_unit
    ),
    'result', p_upper_limit - p_current_value,
    'unit', p_unit,
    'state', case when p_upper_limit - p_current_value >= 0 then 'within_limit' else 'breached' end
  );
$$;

grant execute on function app.distance_to_lower_limit(numeric, numeric, text) to authenticated, service_role;
grant execute on function app.distance_to_upper_limit(numeric, numeric, text) to authenticated, service_role;

create or replace function app.append_user_audit_event(
  p_trace_id uuid,
  p_tenant_id uuid,
  p_event_type text,
  p_subject_type text,
  p_subject_id text,
  p_request_sha256 text,
  p_event_data jsonb
)
returns bigint
language plpgsql
security definer
set search_path = pg_catalog, app, extensions
as $$
declare
  v_actor uuid := app.current_actor_id();
  v_occurred_at timestamptz := now();
  v_previous_hash text;
  v_event_hash text;
  v_id bigint;
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if not app.is_tenant_member(p_tenant_id) then
    raise exception 'Tenant authorization failed' using errcode = '42501';
  end if;

  if p_request_sha256 is not null and p_request_sha256 !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid request SHA-256' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_tenant_id::text, 0));

  select ae.event_hash
  into v_previous_hash
  from app.audit_events ae
  where ae.tenant_id = p_tenant_id
  order by ae.id desc
  limit 1;

  v_event_hash := encode(
    extensions.digest(
      convert_to(
        concat_ws(
          '|',
          coalesce(v_previous_hash, ''),
          to_char(v_occurred_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
          p_tenant_id::text,
          v_actor::text,
          p_event_type,
          coalesce(p_subject_type, ''),
          coalesce(p_subject_id, ''),
          coalesce(p_request_sha256, ''),
          coalesce(p_event_data, '{}'::jsonb)::text
        ),
        'utf8'
      ),
      'sha256'
    ),
    'hex'
  );

  insert into app.audit_events (
    occurred_at,
    trace_id,
    tenant_id,
    actor_user_id,
    actor_type,
    event_type,
    subject_type,
    subject_id,
    request_sha256,
    event_data,
    previous_event_hash,
    event_hash
  )
  values (
    v_occurred_at,
    p_trace_id,
    p_tenant_id,
    v_actor,
    'user',
    p_event_type,
    p_subject_type,
    p_subject_id,
    p_request_sha256,
    coalesce(p_event_data, '{}'::jsonb),
    v_previous_hash,
    v_event_hash
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function app.append_user_audit_event(uuid, uuid, text, text, text, text, jsonb) from public;
grant execute on function app.append_user_audit_event(uuid, uuid, text, text, text, text, jsonb) to authenticated;

create or replace function app.oracle_healthcheck()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, app
as $$
declare
  v_result jsonb;
begin
  if not app.has_any_role(array['support', 'researcher', 'compliance', 'admin', 'owner']::text[]) then
    raise exception 'Staff role required' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'checked_at', now(),
    'embedding_dimensions', 1536,
    'approved_current_chunks', (
      select count(*)
      from app.source_chunks sc
      join app.source_versions sv on sv.id = sc.source_version_id
      where sv.status = 'approved'
        and sv.approved_at is not null
        and (sv.effective_from is null or sv.effective_from <= now())
        and (sv.effective_to is null or sv.effective_to > now())
        and (sv.review_by is null or sv.review_by > now())
        and sv.synthetic = false
    ),
    'stale_critical_sources', (
      select count(*)
      from app.source_versions sv
      where sv.status = 'approved'
        and sv.critical = true
        and sv.review_by is not null
        and sv.review_by <= now()
    ),
    'latest_successful_ingestion', (
      select max(finished_at)
      from app.ingestion_jobs
      where status = 'succeeded'
    ),
    'latest_deployed_release', (
      select max(deployed_at)
      from app.releases
      where status = 'deployed'
    )
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function app.oracle_healthcheck() from public;
grant execute on function app.oracle_healthcheck() to authenticated, service_role;

commit;
