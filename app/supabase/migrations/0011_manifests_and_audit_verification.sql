-- Adapted from the Prop Oracle Complete Build Vault (2026-07-29) for Clerk auth:
-- auth.uid() -> app.current_actor_id(), auth.users -> app.users. See 0000_clerk_identity.sql.
begin;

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

commit;

