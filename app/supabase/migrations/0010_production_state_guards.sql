-- Adapted from the Prop Oracle Complete Build Vault (2026-07-29) for Clerk auth:
-- auth.uid() -> app.current_actor_id(), auth.users -> app.users. See 0000_clerk_identity.sql.
begin;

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

commit;

