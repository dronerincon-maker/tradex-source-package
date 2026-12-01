-- 0012 · Member workspace state (journal, checklist, setup) and manual account snapshots helper.
-- The workspace UI keeps one JSON document per member, mirroring the localStorage
-- shape it already validates client-side (components/member/member-data.ts).
begin;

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

commit;
