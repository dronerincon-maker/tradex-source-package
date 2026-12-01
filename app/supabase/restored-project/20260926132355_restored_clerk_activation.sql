-- Upgrade for TradeXremixmid, inspected 2026-09-26. Do not run the fresh-install migration directory against this project.

begin;
set local search_path=pg_catalog,app,extensions,public;

do $$ begin if to_regclass('app.users') is not null then raise exception 'Clerk bridge already exists; reconcile history instead of replaying'; end if; end $$;

-- 0000 · Identity bridge for Clerk (third-party auth) — TradeX workspace adaptation.
--
-- The Prop Oracle vault schema assumed Supabase Auth (auth.users uuid ids).
-- This workspace authenticates with Clerk, whose user ids are strings such as
-- "user_2abc…". Supabase verifies the Clerk session token (Clerk is enabled as
-- a third-party auth provider) and exposes its claims through auth.jwt().
--
-- app.current_actor_id() maps the Clerk subject to a STABLE uuid (md5 of the
-- subject, cast to uuid). Every vault migration was rewritten to call it
-- instead of auth.uid(), and every auth.users reference now points at
-- app.users, a registry row created on first sign-in by app.ensure_user().

create schema if not exists extensions;
create extension if not exists vector with schema extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create schema if not exists app;
create schema if not exists private;

revoke all on schema private from public, anon, authenticated;
grant usage on schema app to authenticated, service_role;
grant usage on schema extensions to authenticated, service_role;

create or replace function app.clerk_subject()
returns text
language sql
stable
set search_path = pg_catalog, auth
as $$
  select nullif(coalesce(auth.jwt() ->> 'sub', ''), '');
$$;

create or replace function app.actor_id_for_subject(p_subject text)
returns uuid
language sql
immutable
strict
set search_path = pg_catalog
as $$
  select md5('clerk:' || p_subject)::uuid;
$$;

create or replace function app.current_actor_id()
returns uuid
language sql
stable
set search_path = pg_catalog, app
as $$
  select case
    when app.clerk_subject() is null then null
    else app.actor_id_for_subject(app.clerk_subject())
  end;
$$;

create table app.users (
  id uuid primary key,
  clerk_user_id text not null unique,
  email text,
  display_name text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

-- Called by the app on every authenticated request. Idempotent.
create or replace function app.ensure_user(p_email text default null, p_display_name text default null)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, app
as $$
declare
  v_subject text := app.clerk_subject();
  v_id uuid;
begin
  if v_subject is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  v_id := app.current_actor_id();
  if v_subject ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then v_subject := 'supabase:' || v_id::text; end if;
  insert into app.users (id, clerk_user_id, email, display_name)
  values (v_id, v_subject, p_email, p_display_name)
  on conflict (clerk_user_id) do update
    set email = coalesce(excluded.email, app.users.email),
        display_name = coalesce(excluded.display_name, app.users.display_name),
        last_seen_at = now();
  return v_id;
end;
$$;

revoke all on function app.ensure_user(text, text) from public, anon;
grant execute on function app.ensure_user(text, text) to authenticated, service_role;



insert into app.users(id,clerk_user_id,email,display_name) select id,'supabase:'||id::text,email,null from auth.users;

create or replace function app.current_actor_id() returns uuid language sql stable set search_path=pg_catalog,app as $$
select case when app.clerk_subject() is null then null
when app.clerk_subject() ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then app.clerk_subject()::uuid
else app.actor_id_for_subject(app.clerk_subject()) end;
$$;

alter table app.profiles drop constraint profiles_user_id_fkey, add constraint profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES app.users(id) ON DELETE CASCADE;

alter table app.tenant_memberships drop constraint tenant_memberships_user_id_fkey, add constraint tenant_memberships_user_id_fkey FOREIGN KEY (user_id) REFERENCES app.users(id) ON DELETE CASCADE;

alter table app.tenant_memberships drop constraint tenant_memberships_invited_by_fkey, add constraint tenant_memberships_invited_by_fkey FOREIGN KEY (invited_by) REFERENCES app.users(id) ON DELETE SET NULL;

alter table app.idempotency_records drop constraint idempotency_records_user_id_fkey, add constraint idempotency_records_user_id_fkey FOREIGN KEY (user_id) REFERENCES app.users(id) ON DELETE CASCADE;

alter table app.entitlements drop constraint entitlements_user_id_fkey, add constraint entitlements_user_id_fkey FOREIGN KEY (user_id) REFERENCES app.users(id) ON DELETE CASCADE;

alter table app.feature_flags drop constraint feature_flags_approved_by_fkey, add constraint feature_flags_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES app.users(id) ON DELETE SET NULL;

alter table app.source_documents drop constraint source_documents_owner_user_id_fkey, add constraint source_documents_owner_user_id_fkey FOREIGN KEY (owner_user_id) REFERENCES app.users(id) ON DELETE SET NULL;

alter table app.algorithm_versions drop constraint algorithm_versions_approved_by_fkey, add constraint algorithm_versions_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES app.users(id) ON DELETE SET NULL;

alter table app.source_versions drop constraint source_versions_approved_by_fkey, add constraint source_versions_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES app.users(id) ON DELETE SET NULL;

alter table app.source_versions drop constraint source_versions_created_by_fkey, add constraint source_versions_created_by_fkey FOREIGN KEY (created_by) REFERENCES app.users(id) ON DELETE SET NULL;

alter table app.source_approvals drop constraint source_approvals_reviewer_user_id_fkey, add constraint source_approvals_reviewer_user_id_fkey FOREIGN KEY (reviewer_user_id) REFERENCES app.users(id) ON DELETE RESTRICT;

alter table app.ingestion_jobs drop constraint ingestion_jobs_requested_by_fkey, add constraint ingestion_jobs_requested_by_fkey FOREIGN KEY (requested_by) REFERENCES app.users(id) ON DELETE SET NULL;

alter table app.firm_rule_snapshots drop constraint firm_rule_snapshots_approved_by_fkey, add constraint firm_rule_snapshots_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES app.users(id) ON DELETE SET NULL;

alter table app.algorithms drop constraint algorithms_owner_user_id_fkey, add constraint algorithms_owner_user_id_fkey FOREIGN KEY (owner_user_id) REFERENCES app.users(id) ON DELETE SET NULL;

alter table app.evidence_packages drop constraint evidence_packages_approved_by_fkey, add constraint evidence_packages_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES app.users(id) ON DELETE SET NULL;

alter table app.accounts drop constraint accounts_owner_user_id_fkey, add constraint accounts_owner_user_id_fkey FOREIGN KEY (owner_user_id) REFERENCES app.users(id) ON DELETE CASCADE;

alter table app.conversations drop constraint conversations_user_id_fkey, add constraint conversations_user_id_fkey FOREIGN KEY (user_id) REFERENCES app.users(id) ON DELETE CASCADE;

alter table app.oracle_answers drop constraint oracle_answers_user_id_fkey, add constraint oracle_answers_user_id_fkey FOREIGN KEY (user_id) REFERENCES app.users(id) ON DELETE CASCADE;

alter table app.feedback drop constraint feedback_user_id_fkey, add constraint feedback_user_id_fkey FOREIGN KEY (user_id) REFERENCES app.users(id) ON DELETE CASCADE;

alter table app.support_actions drop constraint support_actions_requested_by_fkey, add constraint support_actions_requested_by_fkey FOREIGN KEY (requested_by) REFERENCES app.users(id) ON DELETE RESTRICT;

alter table app.audit_events drop constraint audit_events_actor_user_id_fkey, add constraint audit_events_actor_user_id_fkey FOREIGN KEY (actor_user_id) REFERENCES app.users(id) ON DELETE SET NULL;

alter table app.incidents drop constraint incidents_owner_user_id_fkey, add constraint incidents_owner_user_id_fkey FOREIGN KEY (owner_user_id) REFERENCES app.users(id) ON DELETE SET NULL;

alter table app.releases drop constraint releases_approved_by_product_fkey, add constraint releases_approved_by_product_fkey FOREIGN KEY (approved_by_product) REFERENCES app.users(id) ON DELETE SET NULL;

alter table app.releases drop constraint releases_approved_by_engineering_fkey, add constraint releases_approved_by_engineering_fkey FOREIGN KEY (approved_by_engineering) REFERENCES app.users(id) ON DELETE SET NULL;

alter table app.releases drop constraint releases_approved_by_compliance_fkey, add constraint releases_approved_by_compliance_fkey FOREIGN KEY (approved_by_compliance) REFERENCES app.users(id) ON DELETE SET NULL;

alter table app.releases drop constraint releases_approved_by_support_fkey, add constraint releases_approved_by_support_fkey FOREIGN KEY (approved_by_support) REFERENCES app.users(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION app.is_tenant_member(p_tenant_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'app'
AS $function$
  select exists (
    select 1
    from app.tenant_memberships m
    where m.tenant_id = p_tenant_id
      and m.user_id = app.current_actor_id()
      and m.status = 'active'
  );
$function$
;

CREATE OR REPLACE FUNCTION app.has_tenant_role(p_tenant_id uuid, p_roles text[])
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'app'
AS $function$
  select exists (
    select 1
    from app.tenant_memberships m
    where m.tenant_id = p_tenant_id
      and m.user_id = app.current_actor_id()
      and m.status = 'active'
      and m.role = any (p_roles)
  );
$function$
;

CREATE OR REPLACE FUNCTION app.has_any_role(p_roles text[])
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'app'
AS $function$
  select exists (
    select 1
    from app.tenant_memberships m
    where m.user_id = app.current_actor_id()
      and m.status = 'active'
      and m.role = any (p_roles)
  );
$function$
;

CREATE OR REPLACE FUNCTION app.can_read_source_version(p_source_version_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'app'
AS $function$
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
          and (sv.effective_from is null or sv.effective_from <= timezone('utc', now()))
          and (sv.effective_to is null or sv.effective_to > timezone('utc', now()))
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
$function$
;

CREATE OR REPLACE FUNCTION app.append_user_audit_event(p_trace_id uuid, p_tenant_id uuid, p_event_type text, p_subject_type text, p_subject_id text, p_request_sha256 text, p_event_data jsonb)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'app', 'extensions'
AS $function$
declare
  v_actor uuid := app.current_actor_id();
  v_occurred_at timestamptz := timezone('utc', now());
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
          v_occurred_at::text,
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
$function$
;

CREATE OR REPLACE FUNCTION app.validate_source_approval()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'app'
AS $function$
declare
  v_created_by uuid;
begin
  select sv.created_by into v_created_by
  from app.source_versions sv
  where sv.id = new.source_version_id;

  if v_created_by is not null and v_created_by = new.reviewer_user_id then
    raise exception 'Critical sources require separation between author and reviewer'
      using errcode = '23514';
  end if;

  if new.reviewer_user_id <> app.current_actor_id() then
    raise exception 'Reviewer must match authenticated user'
      using errcode = '42501';
  end if;

  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION app.hybrid_search(p_tenant_id uuid, p_query_text text, p_query_embedding vector, p_mode text, p_match_count integer DEFAULT 12, p_domain text DEFAULT NULL::text, p_require_fresh boolean DEFAULT true, p_include_synthetic boolean DEFAULT false, p_full_text_weight double precision DEFAULT 1.0, p_semantic_weight double precision DEFAULT 1.0, p_rrf_k integer DEFAULT 50, p_embedding_model text DEFAULT NULL::text)
 RETURNS TABLE(source_chunk_id uuid, source_version_id uuid, citation_id text, title text, domain text, authority text, sensitivity text, locator text, heading_path text[], content text, source_url text, effective_from timestamp with time zone, effective_to timestamp with time zone, review_by timestamp with time zone, critical boolean, synthetic boolean, full_text_rank bigint, semantic_rank bigint, rrf_score double precision, cosine_similarity double precision)
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'app', 'extensions'
AS $function$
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
      sc.embedding_model,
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
      and (sv.effective_from is null or sv.effective_from <= timezone('utc', now()))
      and (sv.effective_to is null or sv.effective_to > timezone('utc', now()))
      and (not p_require_fresh or sv.review_by is null or sv.review_by > timezone('utc', now()))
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
    where p_query_embedding is not null
      and (p_embedding_model is null or e.embedding_model = p_embedding_model)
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
$function$
;

CREATE OR REPLACE FUNCTION app.persist_oracle_answer(p_trace_id uuid, p_tenant_id uuid, p_conversation_id uuid, p_mode text, p_question text, p_status text, p_answer_text text, p_structured_answer jsonb, p_model_provider text, p_model_name text, p_model_request_id text, p_prompt_version text, p_retrieval_version text, p_latency_ms integer, p_citation_ids text[], p_calculations jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'app'
AS $function$
declare
  v_user_id uuid := app.current_actor_id();
  v_answer_id uuid;
  v_expected_citations integer;
  v_authorized_citations integer;
  v_calc jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if not app.is_tenant_member(p_tenant_id) then
    raise exception 'Tenant authorization failed' using errcode = '42501';
  end if;

  if p_mode not in ('CSM', 'RULES', 'EDUCATION', 'ADVISORY') then
    raise exception 'Invalid mode' using errcode = '22023';
  end if;

  if p_status not in ('supported', 'limited', 'abstained', 'refused', 'error') then
    raise exception 'Invalid answer status' using errcode = '22023';
  end if;

  if length(trim(p_question)) < 1 or length(p_question) > 8000 then
    raise exception 'Question length is invalid' using errcode = '22023';
  end if;

  if p_conversation_id is not null and not exists (
    select 1
    from app.conversations c
    where c.id = p_conversation_id
      and c.tenant_id = p_tenant_id
      and (
        c.user_id = v_user_id
        or app.has_tenant_role(p_tenant_id, array['support', 'admin', 'owner']::text[])
      )
  ) then
    raise exception 'Conversation authorization failed' using errcode = '42501';
  end if;

  select count(distinct x.citation_id)
  into v_expected_citations
  from unnest(coalesce(p_citation_ids, '{}'::text[])) as x(citation_id);

  select count(distinct sc.citation_id)
  into v_authorized_citations
  from app.source_chunks sc
  where sc.citation_id = any (coalesce(p_citation_ids, '{}'::text[]))
    and app.can_read_source_version(sc.source_version_id);

  if v_expected_citations <> v_authorized_citations then
    raise exception 'One or more citation IDs are missing or unauthorized'
      using errcode = '42501';
  end if;

  insert into app.oracle_answers (
    trace_id,
    tenant_id,
    user_id,
    conversation_id,
    mode,
    question,
    question_sha256,
    status,
    answer_text,
    structured_answer,
    model_provider,
    model_name,
    model_request_id,
    prompt_version,
    retrieval_version,
    latency_ms
  )
  values (
    p_trace_id,
    p_tenant_id,
    v_user_id,
    p_conversation_id,
    p_mode,
    p_question,
    app.sha256_text(p_question),
    p_status,
    p_answer_text,
    p_structured_answer,
    p_model_provider,
    p_model_name,
    p_model_request_id,
    p_prompt_version,
    p_retrieval_version,
    p_latency_ms
  )
  returning id into v_answer_id;

  insert into app.answer_citations (
    answer_id,
    source_chunk_id,
    citation_id,
    claim_indexes
  )
  select
    v_answer_id,
    sc.id,
    sc.citation_id,
    coalesce(
      (
        select array_agg((claim_item.ordinality - 1)::integer order by claim_item.ordinality)
        from jsonb_array_elements(coalesce(p_structured_answer -> 'claims', '[]'::jsonb))
          with ordinality as claim_item(value, ordinality)
        where (claim_item.value -> 'citation_ids') ? sc.citation_id
      ),
      '{}'::integer[]
    )
  from app.source_chunks sc
  where sc.citation_id = any (coalesce(p_citation_ids, '{}'::text[]))
    and app.can_read_source_version(sc.source_version_id);

  for v_calc in
    select value from jsonb_array_elements(coalesce(p_calculations, '[]'::jsonb))
  loop
    insert into app.answer_calculations (
      answer_id,
      calculator_name,
      calculator_version,
      formula,
      inputs,
      result,
      input_source_ids
    )
    values (
      v_answer_id,
      v_calc ->> 'name',
      coalesce(v_calc ->> 'calculator_version', '1.0.0'),
      v_calc ->> 'formula',
      coalesce(v_calc -> 'inputs', '{}'::jsonb),
      coalesce(v_calc -> 'result_record', v_calc),
      coalesce(
        array(
          select jsonb_array_elements_text(coalesce(v_calc -> 'input_source_ids', '[]'::jsonb))::uuid
        ),
        '{}'::uuid[]
      )
    );
  end loop;

  perform app.append_user_audit_event(
    p_trace_id,
    p_tenant_id,
    'oracle_answer_persisted',
    'oracle_answer',
    v_answer_id::text,
    app.sha256_text(p_question),
    jsonb_build_object(
      'mode', p_mode,
      'status', p_status,
      'citation_count', v_expected_citations,
      'calculation_count', jsonb_array_length(coalesce(p_calculations, '[]'::jsonb)),
      'model_provider', p_model_provider,
      'model_name', p_model_name,
      'prompt_version', p_prompt_version,
      'retrieval_version', p_retrieval_version,
      'latency_ms', p_latency_ms
    )
  );

  return v_answer_id;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.oracle_submit_feedback(p_answer_id uuid, p_rating text, p_comment text DEFAULT NULL::text)
 RETURNS TABLE(feedback_id uuid, escalated boolean, already_recorded boolean)
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'app', 'extensions'
AS $function$
declare
  v_tenant_id uuid;
  v_escalated boolean;
  v_id uuid;
  v_existing_rating text;
begin
  if p_rating not in ('helpful','not_helpful','incorrect','outdated','unsafe') then
    raise exception 'Invalid rating' using errcode = '22023';
  end if;

  select oa.tenant_id into v_tenant_id
  from app.oracle_answers oa
  where oa.id = p_answer_id and oa.user_id = app.current_actor_id();

  if v_tenant_id is null then
    raise exception 'Answer not found for this user' using errcode = '42501';
  end if;

  v_escalated := p_rating in ('incorrect','outdated','unsafe');

  insert into app.feedback (tenant_id, answer_id, user_id, rating, comment, escalated)
  values (
    v_tenant_id, p_answer_id, app.current_actor_id(), p_rating,
    nullif(trim(coalesce(p_comment, '')), ''), v_escalated
  )
  on conflict (answer_id, user_id) do nothing
  returning id into v_id;

  if v_id is not null then
    perform app.append_user_audit_event(
      gen_random_uuid(), v_tenant_id, 'oracle_feedback_submitted', 'feedback', v_id::text, null,
      jsonb_build_object('rating', p_rating, 'escalated', v_escalated, 'answer_id', p_answer_id)
    );
    return query select v_id, v_escalated, false;
    return;
  end if;

  select fb.id, fb.rating, fb.escalated
  into v_id, v_existing_rating, v_escalated
  from app.feedback fb
  where fb.answer_id = p_answer_id and fb.user_id = app.current_actor_id();

  perform app.append_user_audit_event(
    gen_random_uuid(), v_tenant_id, 'oracle_feedback_duplicate', 'feedback', v_id::text, null,
    jsonb_build_object(
      'attempted_rating', p_rating,
      'standing_rating', v_existing_rating,
      'answer_id', p_answer_id
    )
  );

  return query select v_id, v_escalated, true;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.oracle_preview_support_action(p_tenant_id uuid, p_answer_id uuid, p_action_type text, p_parameters jsonb, p_preview text, p_ttl_minutes integer DEFAULT 15)
 RETURNS TABLE(action_id uuid, status text, preview text, expires_at timestamp with time zone)
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'app', 'extensions'
AS $function$
declare
  v_id uuid;
  v_expires timestamptz := timezone('utc', now()) + make_interval(mins => greatest(least(p_ttl_minutes, 60), 1));
  v_hash text := app.sha256_text(p_action_type || '|' || coalesce(p_parameters, '{}'::jsonb)::text);
begin
  if p_action_type not in ('open_support_case','request_source_review','request_onboarding_help','request_access_review') then
    raise exception 'Action type is not allowlisted' using errcode = '22023';
  end if;

  insert into app.support_actions (
    tenant_id, requested_by, answer_id, action_type, status,
    preview, parameters, payload_sha256, expires_at
  )
  values (
    p_tenant_id, app.current_actor_id(), p_answer_id, p_action_type, 'pending_confirmation',
    p_preview, coalesce(p_parameters, '{}'::jsonb), v_hash, v_expires
  )
  returning id into v_id;

  perform app.append_user_audit_event(
    gen_random_uuid(), p_tenant_id, 'support_action_previewed', 'support_action', v_id::text, v_hash,
    jsonb_build_object('action_type', p_action_type, 'answer_id', p_answer_id)
  );

  return query select v_id, 'pending_confirmation'::text, p_preview, v_expires;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.oracle_confirm_support_action(p_action_id uuid, p_confirmation boolean)
 RETURNS TABLE(action_id uuid, status text, external_reference text)
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'app', 'extensions'
AS $function$
declare
  v_row app.support_actions;
  v_reference text;
begin
  if p_confirmation is not true then
    raise exception 'Explicit confirmation is required' using errcode = '22023';
  end if;

  select * into v_row from app.support_actions sa
  where sa.id = p_action_id and sa.requested_by = app.current_actor_id();

  if not found then
    raise exception 'Support action not found' using errcode = '42501';
  end if;
  if v_row.status <> 'pending_confirmation' then
    raise exception 'Support action is not awaiting confirmation' using errcode = '55000';
  end if;
  if v_row.expires_at <= timezone('utc', now()) then
    update app.support_actions set status = 'expired' where id = p_action_id;
    raise exception 'Support action expired before confirmation' using errcode = '55000';
  end if;

  -- MVP execution target is an internal case record. No external system is
  -- called here; wiring a CRM endpoint is an explicit Phase 4 decision.
  v_reference := 'CASE-' || upper(substr(replace(p_action_id::text, '-', ''), 1, 10));

  update app.support_actions
  set status = 'succeeded',
      confirmed_at = timezone('utc', now()),
      executed_at = timezone('utc', now()),
      external_reference = v_reference,
      result = jsonb_build_object(
        'queued', true,
        'channel', 'internal_case_queue',
        'note', 'No external CRM is connected in this build.'
      )
  where id = p_action_id;

  perform app.append_user_audit_event(
    gen_random_uuid(), v_row.tenant_id, 'support_action_confirmed', 'support_action',
    p_action_id::text, v_row.payload_sha256,
    jsonb_build_object('action_type', v_row.action_type, 'external_reference', v_reference)
  );

  return query select p_action_id, 'succeeded'::text, v_reference;
end;
$function$
;

alter policy "profiles_select_own_or_staff" on app."profiles" using (((user_id = app.current_actor_id()) OR app.has_any_role(ARRAY['support'::text, 'admin'::text, 'owner'::text])));

alter policy "profiles_insert_own" on app."profiles" with check ((user_id = app.current_actor_id()));

alter policy "profiles_update_own" on app."profiles" using ((user_id = app.current_actor_id())) with check ((user_id = app.current_actor_id()));

alter policy "memberships_select" on app."tenant_memberships" using (((user_id = app.current_actor_id()) OR app.has_tenant_role(tenant_id, ARRAY['support'::text, 'admin'::text, 'owner'::text])));

alter policy "entitlements_select" on app."entitlements" using ((app.is_tenant_member(tenant_id) AND ((user_id = app.current_actor_id()) OR (user_id IS NULL) OR app.has_tenant_role(tenant_id, ARRAY['support'::text, 'admin'::text, 'owner'::text]))));

alter policy "source_approvals_insert" on app."source_approvals" with check ((app.can_manage_sources() AND (reviewer_user_id = app.current_actor_id())));

alter policy "accounts_select" on app."accounts" using ((app.is_tenant_member(tenant_id) AND ((owner_user_id = app.current_actor_id()) OR app.has_tenant_role(tenant_id, ARRAY['support'::text, 'admin'::text, 'owner'::text]))));

alter policy "accounts_insert_own" on app."accounts" with check ((app.is_tenant_member(tenant_id) AND (owner_user_id = app.current_actor_id())));

alter policy "accounts_update" on app."accounts" using ((app.is_tenant_member(tenant_id) AND ((owner_user_id = app.current_actor_id()) OR app.has_tenant_role(tenant_id, ARRAY['support'::text, 'admin'::text, 'owner'::text])))) with check ((app.is_tenant_member(tenant_id) AND ((owner_user_id = app.current_actor_id()) OR app.has_tenant_role(tenant_id, ARRAY['support'::text, 'admin'::text, 'owner'::text]))));

alter policy "account_snapshots_select" on app."account_snapshots" using ((app.is_tenant_member(tenant_id) AND (EXISTS ( SELECT 1
   FROM app.accounts a
  WHERE ((a.id = account_snapshots.account_id) AND ((a.owner_user_id = app.current_actor_id()) OR app.has_tenant_role(a.tenant_id, ARRAY['support'::text, 'admin'::text, 'owner'::text])))))));

alter policy "account_snapshots_insert" on app."account_snapshots" with check ((app.is_tenant_member(tenant_id) AND (EXISTS ( SELECT 1
   FROM app.accounts a
  WHERE ((a.id = account_snapshots.account_id) AND (a.owner_user_id = app.current_actor_id()))))));

alter policy "conversations_select" on app."conversations" using ((app.is_tenant_member(tenant_id) AND ((user_id = app.current_actor_id()) OR app.has_tenant_role(tenant_id, ARRAY['support'::text, 'admin'::text, 'owner'::text]))));

alter policy "conversations_insert_own" on app."conversations" with check ((app.is_tenant_member(tenant_id) AND (user_id = app.current_actor_id())));

alter policy "conversations_update" on app."conversations" using ((app.is_tenant_member(tenant_id) AND ((user_id = app.current_actor_id()) OR app.has_tenant_role(tenant_id, ARRAY['support'::text, 'admin'::text, 'owner'::text])))) with check ((app.is_tenant_member(tenant_id) AND ((user_id = app.current_actor_id()) OR app.has_tenant_role(tenant_id, ARRAY['support'::text, 'admin'::text, 'owner'::text]))));

alter policy "oracle_answers_select" on app."oracle_answers" using ((app.is_tenant_member(tenant_id) AND ((user_id = app.current_actor_id()) OR app.has_tenant_role(tenant_id, ARRAY['support'::text, 'admin'::text, 'owner'::text]))));

alter policy "oracle_answers_insert_own" on app."oracle_answers" with check ((app.is_tenant_member(tenant_id) AND (user_id = app.current_actor_id())));

alter policy "answer_citations_select" on app."answer_citations" using ((EXISTS ( SELECT 1
   FROM app.oracle_answers oa
  WHERE ((oa.id = answer_citations.answer_id) AND app.is_tenant_member(oa.tenant_id) AND ((oa.user_id = app.current_actor_id()) OR app.has_tenant_role(oa.tenant_id, ARRAY['support'::text, 'admin'::text, 'owner'::text]))))));

alter policy "answer_citations_insert" on app."answer_citations" with check ((EXISTS ( SELECT 1
   FROM app.oracle_answers oa
  WHERE ((oa.id = answer_citations.answer_id) AND (oa.user_id = app.current_actor_id()) AND app.is_tenant_member(oa.tenant_id)))));

alter policy "answer_calculations_select" on app."answer_calculations" using ((EXISTS ( SELECT 1
   FROM app.oracle_answers oa
  WHERE ((oa.id = answer_calculations.answer_id) AND app.is_tenant_member(oa.tenant_id) AND ((oa.user_id = app.current_actor_id()) OR app.has_tenant_role(oa.tenant_id, ARRAY['support'::text, 'admin'::text, 'owner'::text]))))));

alter policy "answer_calculations_insert" on app."answer_calculations" with check ((EXISTS ( SELECT 1
   FROM app.oracle_answers oa
  WHERE ((oa.id = answer_calculations.answer_id) AND (oa.user_id = app.current_actor_id()) AND app.is_tenant_member(oa.tenant_id)))));

alter policy "feedback_select" on app."feedback" using (((user_id = app.current_actor_id()) OR app.has_tenant_role(tenant_id, ARRAY['support'::text, 'admin'::text, 'owner'::text])));

alter policy "feedback_insert" on app."feedback" with check (((user_id = app.current_actor_id()) AND app.is_tenant_member(tenant_id) AND (EXISTS ( SELECT 1
   FROM app.oracle_answers oa
  WHERE ((oa.id = feedback.answer_id) AND (oa.user_id = app.current_actor_id()) AND (oa.tenant_id = feedback.tenant_id))))));

alter policy "support_actions_select" on app."support_actions" using (((requested_by = app.current_actor_id()) OR app.has_tenant_role(tenant_id, ARRAY['support'::text, 'admin'::text, 'owner'::text])));

alter policy "support_actions_insert" on app."support_actions" with check (((requested_by = app.current_actor_id()) AND app.is_tenant_member(tenant_id)));

alter policy "support_actions_update" on app."support_actions" using (((requested_by = app.current_actor_id()) OR app.has_tenant_role(tenant_id, ARRAY['support'::text, 'admin'::text, 'owner'::text]))) with check (((requested_by = app.current_actor_id()) OR app.has_tenant_role(tenant_id, ARRAY['support'::text, 'admin'::text, 'owner'::text])));

alter policy "idempotency_select_own" on app."idempotency_records" using (((user_id = app.current_actor_id()) AND app.is_tenant_member(tenant_id)));

alter policy "idempotency_insert_own" on app."idempotency_records" with check (((user_id = app.current_actor_id()) AND app.is_tenant_member(tenant_id)));

alter policy "idempotency_update_own" on app."idempotency_records" using (((user_id = app.current_actor_id()) AND app.is_tenant_member(tenant_id))) with check (((user_id = app.current_actor_id()) AND app.is_tenant_member(tenant_id)));

-- Adapted from the Prop Oracle Complete Build Vault (2026-07-29) for Clerk auth:
-- auth.uid() -> app.current_actor_id(), auth.users -> app.users. See 0000_clerk_identity.sql.

create or replace function app.validate_critical_source_approval()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if new.status = 'approved' and new.critical = true and new.review_by is null then
    raise exception 'Critical approved sources require review_by'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger source_versions_validate_critical_review
before insert or update of status, critical, review_by on app.source_versions
for each row execute function app.validate_critical_source_approval();

create or replace function app.validate_product_offer_state()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, app
as $$
begin
  if new.status = 'active' then
    if new.customer_visible <> true or new.source_version_id is null then
      raise exception 'Active product offers require customer visibility and an approved source'
        using errcode = '23514';
    end if;
    if not exists (
      select 1 from app.source_versions sv
      where sv.id = new.source_version_id
        and sv.status = 'approved'
        and sv.approved_at is not null
        and (sv.effective_from is null or sv.effective_from <= now())
        and (sv.effective_to is null or sv.effective_to > now())
        and (sv.review_by is null or sv.review_by > now())
    ) then
      raise exception 'Product offer source is not approved and current'
        using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

create trigger product_offers_validate_state
before insert or update of status, customer_visible, source_version_id on app.product_offers
for each row execute function app.validate_product_offer_state();

create or replace function app.validate_product_feature_state()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, app
as $$
begin
  if new.status = 'active' then
    if new.customer_visible <> true or new.source_version_id is null then
      raise exception 'Active product features require customer visibility and an approved source'
        using errcode = '23514';
    end if;
    if not exists (
      select 1 from app.source_versions sv
      where sv.id = new.source_version_id
        and sv.status = 'approved'
        and sv.approved_at is not null
        and (sv.effective_from is null or sv.effective_from <= now())
        and (sv.effective_to is null or sv.effective_to > now())
        and (sv.review_by is null or sv.review_by > now())
    ) then
      raise exception 'Product feature source is not approved and current'
        using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

create trigger product_features_validate_state
before insert or update of status, customer_visible, source_version_id on app.product_features
for each row execute function app.validate_product_feature_state();

create or replace function app.validate_firm_rule_snapshot_state()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, app
as $$
begin
  if new.status = 'approved' then
    if not exists (
      select 1 from app.source_versions sv
      where sv.id = new.source_version_id
        and sv.status = 'approved'
        and sv.critical = true
        and sv.review_by > now()
    ) then
      raise exception 'Approved firm rules require a current approved critical source'
        using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

create trigger firm_rule_snapshots_validate_state
before insert or update of status, source_version_id on app.firm_rule_snapshots
for each row execute function app.validate_firm_rule_snapshot_state();

create or replace function app.validate_evidence_package_state()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, app
as $$
begin
  if new.status = 'approved' then
    if new.synthetic = true then
      raise exception 'Synthetic evidence cannot be approved for production'
        using errcode = '23514';
    end if;
    if not exists (
      select 1 from app.source_versions sv
      where sv.id = new.source_version_id
        and sv.status = 'approved'
    ) then
      raise exception 'Evidence package requires an approved source version'
        using errcode = '23514';
    end if;
    if not exists (
      select 1 from app.algorithm_versions av
      where av.id = new.algorithm_version_id
        and av.status in ('approved', 'active')
        and av.artifact_sha256 is not null
    ) then
      raise exception 'Evidence package requires an approved algorithm version'
        using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

create trigger evidence_packages_validate_state
before insert or update of status, synthetic, source_version_id, algorithm_version_id
on app.evidence_packages
for each row execute function app.validate_evidence_package_state();

create or replace function app.validate_algorithm_version_state()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, app
as $$
begin
  if new.status in ('approved', 'active') then
    if new.source_version_id is null or not exists (
      select 1 from app.source_versions sv
      where sv.id = new.source_version_id
        and sv.status = 'approved'
    ) then
      raise exception 'Approved algorithm versions require approved documentation'
        using errcode = '23514';
    end if;
  end if;
  if new.status = 'active' and not exists (
    select 1 from app.evidence_packages ep
    where ep.algorithm_version_id = new.id
      and ep.status = 'approved'
      and ep.synthetic = false
  ) then
    raise exception 'Active algorithm versions require approved non-synthetic evidence'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger algorithm_versions_validate_state
before insert or update of status, source_version_id on app.algorithm_versions
for each row execute function app.validate_algorithm_version_state();

create or replace function app.validate_algorithm_state()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, app
as $$
begin
  if new.status = 'active' then
    if new.customer_visible <> true then
      raise exception 'Active customer algorithm requires customer_visible=true'
        using errcode = '23514';
    end if;
    if not exists (
      select 1 from app.algorithm_versions av
      where av.algorithm_id = new.id
        and av.status = 'active'
    ) then
      raise exception 'Active algorithm requires an active verified version'
        using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

create trigger algorithms_validate_state
before insert or update of status, customer_visible on app.algorithms
for each row execute function app.validate_algorithm_state();



-- Adapted from the Prop Oracle Complete Build Vault (2026-07-29) for Clerk auth:
-- auth.uid() -> app.current_actor_id(), auth.users -> app.users. See 0000_clerk_identity.sql.

create or replace function app.build_source_manifest(p_environment text)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, app
as $$
declare
  v_manifest jsonb;
begin
  if p_environment not in ('development', 'staging', 'production') then
    raise exception 'Invalid environment' using errcode = '22023';
  end if;
  if not app.has_any_role(array['researcher', 'compliance', 'admin', 'owner']::text[]) then
    raise exception 'Source-management role required' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'schema_version', '1.0.0',
    'manifest_version', to_char(now() at time zone 'UTC', 'YYYYMMDDHH24MISS'),
    'generated_at', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
    'environment', p_environment,
    'embedding_model', coalesce(
      (
        select sc.embedding_model
        from app.source_chunks sc
        join app.source_versions sv on sv.id = sc.source_version_id
        where sv.status = 'approved'
        group by sc.embedding_model
        order by count(*) desc, sc.embedding_model
        limit 1
      ),
      'text-embedding-3-small'
    ),
    'embedding_dimensions', 1536,
    'sources', coalesce(
      jsonb_agg(
        jsonb_build_object(
          'source_version_id', sv.id,
          'document_id', sd.id,
          'domain', sd.domain,
          'status', sv.status,
          'content_sha256', sv.content_sha256,
          'effective_from', sv.effective_from,
          'effective_to', sv.effective_to,
          'review_by', sv.review_by,
          'allowed_modes', sv.allowed_modes,
          'synthetic', sv.synthetic
        )
        order by sd.domain, sd.canonical_key, sv.version_label, sv.id
      ),
      '[]'::jsonb
    )
  )
  into v_manifest
  from app.source_versions sv
  join app.source_documents sd on sd.id = sv.document_id
  where sv.status = 'approved'
    and sv.approved_at is not null
    and (sv.effective_from is null or sv.effective_from <= now())
    and (sv.effective_to is null or sv.effective_to > now())
    and (p_environment <> 'production' or sv.synthetic = false);

  return jsonb_build_object(
    'manifest', v_manifest,
    'source_manifest_sha256', app.sha256_text(v_manifest::text)
  );
end;
$$;

revoke all on function app.build_source_manifest(text) from public, anon;
grant execute on function app.build_source_manifest(text) to authenticated, service_role;

create or replace function app.verify_audit_chain(p_tenant_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, app, extensions
as $$
declare
  v_row record;
  v_previous_hash text := null;
  v_expected_hash text;
  v_checked bigint := 0;
begin
  if not app.has_tenant_role(
    p_tenant_id,
    array['compliance', 'admin', 'owner']::text[]
  ) then
    raise exception 'Compliance or administrator role required'
      using errcode = '42501';
  end if;

  for v_row in
    select *
    from app.audit_events ae
    where ae.tenant_id = p_tenant_id
    order by ae.id
  loop
    if v_row.previous_event_hash is distinct from v_previous_hash then
      return jsonb_build_object(
        'valid', false,
        'checked_events', v_checked,
        'failed_event_id', v_row.id,
        'reason', 'previous_event_hash_mismatch'
      );
    end if;

    v_expected_hash := encode(
      extensions.digest(
        convert_to(
          concat_ws(
            '|',
            coalesce(v_previous_hash, ''),
            to_char(v_row.occurred_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
            v_row.tenant_id::text,
            v_row.actor_user_id::text,
            v_row.event_type,
            coalesce(v_row.subject_type, ''),
            coalesce(v_row.subject_id, ''),
            coalesce(v_row.request_sha256, ''),
            coalesce(v_row.event_data, '{}'::jsonb)::text
          ),
          'utf8'
        ),
        'sha256'
      ),
      'hex'
    );

    if v_row.event_hash <> v_expected_hash then
      return jsonb_build_object(
        'valid', false,
        'checked_events', v_checked,
        'failed_event_id', v_row.id,
        'reason', 'event_hash_mismatch'
      );
    end if;

    v_previous_hash := v_row.event_hash;
    v_checked := v_checked + 1;
  end loop;

  return jsonb_build_object(
    'valid', true,
    'checked_events', v_checked,
    'last_event_hash', v_previous_hash,
    'verified_at', now()
  );
end;
$$;

revoke all on function app.verify_audit_chain(uuid) from public, anon;
grant execute on function app.verify_audit_chain(uuid) to authenticated, service_role;



-- 0012 · Member workspace state (journal, checklist, setup) and manual account snapshots helper.
-- The workspace UI keeps one JSON document per member, mirroring the localStorage
-- shape it already validates client-side (components/member/member-data.ts).

create table app.workspace_state (
  user_id uuid primary key references app.users(id) on delete cascade,
  mode text not null default 'personal' check (mode in ('demo', 'personal')),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create trigger workspace_state_set_updated_at
before update on app.workspace_state
for each row execute function app.set_updated_at();

alter table app.workspace_state enable row level security;
grant select, insert, update on app.workspace_state to authenticated;
grant all on app.workspace_state to service_role;

create policy workspace_state_own_select on app.workspace_state for select to authenticated
  using (user_id = app.current_actor_id());
create policy workspace_state_own_insert on app.workspace_state for insert to authenticated
  with check (user_id = app.current_actor_id());
create policy workspace_state_own_update on app.workspace_state for update to authenticated
  using (user_id = app.current_actor_id()) with check (user_id = app.current_actor_id());

-- Members read their own tenant memberships already (0007). This helper lets the
-- app resolve "which tenant am I in" in one call.
create or replace function app.my_memberships()
returns table (tenant_id uuid, tenant_slug text, tenant_name text, role text)
language sql
stable
security invoker
set search_path = pg_catalog, app
as $$
  select m.tenant_id, t.slug, t.name, m.role
  from app.tenant_memberships m
  join app.tenants t on t.id = m.tenant_id
  where m.user_id = app.current_actor_id() and m.status = 'active'
  order by t.created_at;
$$;
grant execute on function app.my_memberships() to authenticated, service_role;




-- Identity rows contain personal data. The original Clerk baseline omitted RLS here.
alter table app.users enable row level security;
revoke all on app.users from public, anon, authenticated;
grant select on app.users to authenticated;
grant all on app.users to service_role;
create policy users_select_own on app.users for select to authenticated
  using (id = app.current_actor_id());

-- Source managers retain global source access, but tenant-owned documents are scoped.
create or replace function app.can_manage_source_document(p_document_id uuid)
returns boolean language sql stable security definer set search_path = pg_catalog, app as $$
  select exists(select 1 from app.source_documents d where d.id = p_document_id
    and app.can_manage_sources()
    and (d.tenant_id is null or app.has_tenant_role(d.tenant_id, array['researcher','compliance','admin','owner']::text[])));
$$;
revoke all on function app.can_manage_source_document(uuid) from public, anon;
grant execute on function app.can_manage_source_document(uuid) to authenticated, service_role;

create or replace function app.can_read_source_version(p_source_version_id uuid)
returns boolean language sql stable security definer set search_path = pg_catalog, app as $$
  select exists (
    select 1 from app.source_versions v join app.source_documents d on d.id=v.document_id
    where v.id=p_source_version_id and app.current_actor_id() is not null and (
      app.can_manage_source_document(d.id)
      or (
        app.has_any_role(array['member','support','researcher','compliance','admin','owner']::text[])
        and v.status='approved' and v.customer_visible and v.approved_at is not null
        and not v.synthetic and d.authority <> 'synthetic'
        and (v.effective_from is null or v.effective_from <= now())
        and (v.effective_to is null or v.effective_to > now())
        and (v.review_by is null or v.review_by > now())
        and (not v.critical or v.review_by > now())
        and (d.tenant_id is null or app.is_tenant_member(d.tenant_id))
        and (d.sensitivity='public' or (d.sensitivity='customer' and d.owner_user_id=app.current_actor_id()))
      )
    )
  );
$$;

alter policy source_documents_select on app.source_documents using (
  app.can_manage_source_document(id) or exists(select 1 from app.source_versions v where v.document_id=source_documents.id and app.can_read_source_version(v.id))
);
alter policy source_documents_manage on app.source_documents
  using (app.can_manage_source_document(id))
  with check (app.can_manage_sources() and (tenant_id is null or app.has_tenant_role(tenant_id,array['researcher','compliance','admin','owner']::text[])));
alter policy source_versions_manage on app.source_versions
  using (app.can_manage_source_document(document_id)) with check (app.can_manage_source_document(document_id));
alter policy source_approvals_select on app.source_approvals using (
  exists(select 1 from app.source_versions v where v.id=source_version_id and app.can_manage_source_document(v.document_id))
);
alter policy source_approvals_insert on app.source_approvals with check (
  reviewer_user_id=app.current_actor_id() and exists(select 1 from app.source_versions v where v.id=source_version_id and app.can_manage_source_document(v.document_id))
);
alter policy source_chunks_manage on app.source_chunks
  using (exists(select 1 from app.source_versions v where v.id=source_version_id and app.can_manage_source_document(v.document_id)))
  with check (exists(select 1 from app.source_versions v where v.id=source_version_id and app.can_manage_source_document(v.document_id)));
alter policy ingestion_jobs_staff on app.ingestion_jobs using (
  exists(select 1 from app.source_versions v where v.id=source_version_id and app.can_manage_source_document(v.document_id))
);
alter policy ingestion_jobs_manage on app.ingestion_jobs
  using (exists(select 1 from app.source_versions v where v.id=source_version_id and app.can_manage_source_document(v.document_id)))
  with check (exists(select 1 from app.source_versions v where v.id=source_version_id and app.can_manage_source_document(v.document_id)));

-- SQL NULL must not let a service-role caller impersonate an approval reviewer.
create or replace function app.validate_source_approval()
returns trigger language plpgsql security definer set search_path=pg_catalog,app as $$
declare v_author uuid; v_document uuid;
begin
  select created_by,document_id into v_author,v_document from app.source_versions where id=new.source_version_id;
  if app.current_actor_id() is null or new.reviewer_user_id is distinct from app.current_actor_id()
     or not app.can_manage_source_document(v_document) then
    raise exception 'Authenticated source reviewer required' using errcode='42501';
  end if;
  if v_author is null or v_author=new.reviewer_user_id then
    raise exception 'A separate identified source author is required' using errcode='23514';
  end if;
  if length(trim(new.rationale)) < 8 then
    raise exception 'A review rationale is required' using errcode='23514';
  end if;
  return new;
end;
$$;

-- An approval cannot make an incomplete ingestion customer-visible.
create or replace function app.validate_source_ingestion_ready()
returns trigger language plpgsql security definer set search_path=pg_catalog,app as $$
declare v_count integer; v_expected integer;
begin
  if new.status='approved' and old.status is distinct from 'approved' then
    if new.synthetic then raise exception 'Synthetic sources cannot be approved for activation' using errcode='23514'; end if;
    select count(*) into v_count from app.source_chunks where source_version_id=new.id;
    select chunk_count into v_expected from app.ingestion_jobs where source_version_id=new.id and status='succeeded' order by finished_at desc limit 1;
    if v_count=0 or v_expected is null or v_expected <> v_count then
      raise exception 'Approval requires a completed ingestion with matching chunks' using errcode='23514';
    end if;
    if new.critical and (new.review_by is null or new.review_by <= now()) then
      raise exception 'Critical sources require a future review deadline' using errcode='23514';
    end if;
  end if;
  return new;
end;
$$;
create trigger source_versions_ingestion_ready before update of status on app.source_versions
for each row execute function app.validate_source_ingestion_ready();

-- Production APIs must never expose historical development impersonation/embedding helpers.
do $$ declare f record; begin
  for f in select p.oid::regprocedure as signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where (n.nspname='app' and p.proname like 'dev_%')
       or (n.nspname='public' and p.proname in ('oracle_dev_embed','rls_auto_enable','oracle_landing_stats'))
  loop execute format('revoke all on function %s from public, anon, authenticated, service_role',f.signature); end loop;
end $$;
revoke all on function app.validate_source_approval(), app.validate_source_ingestion_ready() from public, anon, authenticated;




-- Direct Data API access must honor the same active-membership gate as the app.
create policy workspace_active_membership on app.workspace_state as restrictive for all to authenticated
using (app.has_any_role(array['member','support','researcher','compliance','admin','owner']::text[]))
with check (app.has_any_role(array['member','support','researcher','compliance','admin','owner']::text[]));

notify pgrst, 'reload schema';

commit;
