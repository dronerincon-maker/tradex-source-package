begin;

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

commit;
