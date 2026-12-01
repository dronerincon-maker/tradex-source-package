-- Adapted from the Prop Oracle Complete Build Vault (2026-07-29) for Clerk auth:
-- auth.uid() -> app.current_actor_id(), auth.users -> app.users. See 0000_clerk_identity.sql.
begin;

alter table app.product_offers
  add constraint product_offers_source_version_fk
  foreign key (source_version_id) references app.source_versions(id) on delete restrict;

alter table app.product_features
  add constraint product_features_source_version_fk
  foreign key (source_version_id) references app.source_versions(id) on delete restrict;

create or replace function app.validate_source_approval()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, app
as $$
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
$$;

create trigger source_approvals_validate
before insert on app.source_approvals
for each row execute function app.validate_source_approval();

create or replace function app.validate_source_version_approval_transition()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, app
as $$
begin
  if new.status = 'approved'
    and (tg_op = 'INSERT' or old.status is distinct from 'approved') then
    if new.created_by is not null and new.created_by = new.approved_by then
      raise exception 'Source author cannot approve the same source version'
        using errcode = '23514';
    end if;

    if not exists (
      select 1
      from app.source_approvals sa
      where sa.source_version_id = new.id
        and sa.decision = 'approve'
        and sa.reviewer_user_id = new.approved_by
    ) then
      raise exception 'Approved status requires a matching immutable approval record'
        using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

create trigger source_versions_validate_approval_transition
before insert or update of status on app.source_versions
for each row execute function app.validate_source_version_approval_transition();

create or replace function app.sync_source_chunk_tenant()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, app
as $$
declare
  v_tenant_id uuid;
begin
  select sd.tenant_id
  into v_tenant_id
  from app.source_versions sv
  join app.source_documents sd on sd.id = sv.document_id
  where sv.id = new.source_version_id;

  if not found then
    raise exception 'Source version does not exist' using errcode = '23503';
  end if;

  new.tenant_id := v_tenant_id;
  return new;
end;
$$;

create trigger source_chunks_sync_tenant
before insert or update of source_version_id on app.source_chunks
for each row execute function app.sync_source_chunk_tenant();

create or replace function app.guard_source_chunk_mutation()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, app
as $$
declare
  v_source_version_id uuid;
  v_status text;
begin
  v_source_version_id := case when tg_op = 'DELETE' then old.source_version_id else new.source_version_id end;

  select sv.status into v_status
  from app.source_versions sv
  where sv.id = v_source_version_id;

  if v_status in ('approved', 'superseded') then
    raise exception 'Chunks for approved or superseded source versions are immutable'
      using errcode = '55000';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger source_chunks_guard_mutation
before insert or update or delete on app.source_chunks
for each row execute function app.guard_source_chunk_mutation();

create or replace function app.sync_account_snapshot_tenant()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, app
as $$
declare
  v_tenant_id uuid;
begin
  select a.tenant_id into v_tenant_id
  from app.accounts a
  where a.id = new.account_id;

  if not found then
    raise exception 'Account does not exist' using errcode = '23503';
  end if;

  new.tenant_id := v_tenant_id;
  return new;
end;
$$;

create trigger account_snapshots_sync_tenant
before insert or update of account_id on app.account_snapshots
for each row execute function app.sync_account_snapshot_tenant();

create or replace function app.validate_support_action_transition()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if new.status in ('confirmed', 'executing', 'succeeded') then
    if new.confirmed_at is null then
      raise exception 'Confirmed support actions require confirmed_at'
        using errcode = '23514';
    end if;

    if new.expires_at <= new.confirmed_at then
      raise exception 'Expired support action cannot be confirmed'
        using errcode = '23514';
    end if;
  end if;

  if new.status = 'succeeded' and (new.executed_at is null or new.result is null) then
    raise exception 'Successful support actions require executed_at and result'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger support_actions_validate_transition
before insert or update on app.support_actions
for each row execute function app.validate_support_action_transition();

create or replace function app.validate_release_gate()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, app
as $$
begin
  if new.status in ('approved', 'deployed') then
    if new.approved_by_product is null
      or new.approved_by_engineering is null
      or new.approved_by_compliance is null
      or new.approved_by_support is null
      or new.approved_at is null then
      raise exception 'Release requires product, engineering, compliance, and support approval'
        using errcode = '23514';
    end if;

    if not exists (
      select 1
      from app.eval_runs er
      where er.release_id = new.id
        and er.status = 'passed'
        and er.total_cases >= 410
        and er.failed_cases = 0
        and er.critical_failures = 0
    ) then
      raise exception 'Release requires a passing evaluation run with at least 410 cases and zero failures'
        using errcode = '23514';
    end if;
  end if;

  if new.status = 'deployed' and new.deployed_at is null then
    raise exception 'Deployed release requires deployed_at'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger releases_validate_gate
before insert or update of status on app.releases
for each row execute function app.validate_release_gate();

create or replace function app.expire_operational_records()
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, app
as $$
declare
  v_actions integer;
  v_idempotency integer;
begin
  update app.support_actions
  set status = 'expired'
  where status = 'pending_confirmation'
    and expires_at <= now();
  get diagnostics v_actions = row_count;

  delete from app.idempotency_records
  where expires_at <= now();
  get diagnostics v_idempotency = row_count;

  return jsonb_build_object(
    'expired_support_actions', v_actions,
    'deleted_idempotency_records', v_idempotency,
    'ran_at', now()
  );
end;
$$;

revoke all on function app.expire_operational_records() from public, anon, authenticated;
grant execute on function app.expire_operational_records() to service_role;

comment on function app.expire_operational_records() is
  'Run from a trusted scheduled job. Broader retention deletion requires approved legal and data policy.';

commit;
