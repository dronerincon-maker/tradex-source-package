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
begin;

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
  v_id := app.actor_id_for_subject(v_subject);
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

commit;
