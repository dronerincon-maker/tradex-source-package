-- Adapted from the Prop Oracle Complete Build Vault (2026-07-29) for Clerk auth:
-- auth.uid() -> app.current_actor_id(), auth.users -> app.users. See 0000_clerk_identity.sql.
begin;

create or replace function app.persist_oracle_answer(
  p_trace_id uuid,
  p_tenant_id uuid,
  p_conversation_id uuid,
  p_mode text,
  p_question text,
  p_status text,
  p_answer_text text,
  p_structured_answer jsonb,
  p_model_provider text,
  p_model_name text,
  p_model_request_id text,
  p_prompt_version text,
  p_retrieval_version text,
  p_latency_ms integer,
  p_citation_ids text[],
  p_calculations jsonb
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, app
as $$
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
$$;

revoke all on function app.persist_oracle_answer(
  uuid,
  uuid,
  uuid,
  text,
  text,
  text,
  text,
  jsonb,
  text,
  text,
  text,
  text,
  text,
  integer,
  text[],
  jsonb
) from public, anon;

grant execute on function app.persist_oracle_answer(
  uuid,
  uuid,
  uuid,
  text,
  text,
  text,
  text,
  jsonb,
  text,
  text,
  text,
  text,
  text,
  integer,
  text[],
  jsonb
) to authenticated;

commit;

