-- Adapted from the Prop Oracle Complete Build Vault (2026-07-29) for Clerk auth:
-- auth.uid() -> app.current_actor_id(), auth.users -> app.users. See 0000_clerk_identity.sql.
begin;

create table app.tenants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null check (length(trim(name)) between 1 and 160),
  status text not null default 'active'
    check (status in ('active', 'suspended', 'closed')),
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table app.profiles (
  user_id uuid primary key references app.users(id) on delete cascade,
  display_name text,
  corporate_email boolean not null default false,
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table app.tenant_memberships (
  tenant_id uuid not null references app.tenants(id) on delete cascade,
  user_id uuid not null references app.users(id) on delete cascade,
  role text not null default 'member'
    check (role in ('member', 'support', 'researcher', 'compliance', 'admin', 'owner')),
  status text not null default 'active'
    check (status in ('invited', 'active', 'suspended', 'revoked')),
  invited_by uuid references app.users(id) on delete set null,
  joined_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (tenant_id, user_id)
);

create table app.product_offers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null,
  status text not null default 'draft'
    check (status in ('draft', 'approved', 'active', 'paused', 'retired', 'unreleased')),
  customer_visible boolean not null default false,
  billing_currency text check (billing_currency ~ '^[A-Z]{3}$'),
  monthly_display_amount numeric(14,2) check (monthly_display_amount >= 0),
  billing_interval text
    check (billing_interval in ('one_time', 'monthly', 'quarterly', 'annual', 'unconfirmed')),
  billed_amount numeric(14,2) check (billed_amount >= 0),
  pif_amount numeric(14,2) check (pif_amount >= 0),
  pif_method_policy text,
  seat_cap integer check (seat_cap > 0),
  effective_from timestamptz,
  effective_to timestamptz,
  source_version_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (effective_to is null or effective_from is null or effective_to > effective_from)
);

create table app.product_features (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references app.product_offers(id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null,
  status text not null
    check (status in ('draft', 'approved', 'active', 'paused', 'retired', 'unreleased', 'withheld')),
  customer_visible boolean not null default false,
  description text,
  source_version_id uuid,
  effective_from timestamptz,
  effective_to timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (offer_id, slug),
  check (effective_to is null or effective_from is null or effective_to > effective_from)
);

create table app.entitlements (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references app.tenants(id) on delete cascade,
  user_id uuid references app.users(id) on delete cascade,
  offer_id uuid not null references app.product_offers(id) on delete restrict,
  status text not null
    check (status in ('pending', 'active', 'past_due', 'suspended', 'cancelled', 'expired')),
  starts_at timestamptz not null,
  ends_at timestamptz,
  external_reference text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at)
);

create table app.feature_flags (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references app.tenants(id) on delete cascade,
  key text not null check (key ~ '^[a-z0-9]+(?:[._-][a-z0-9]+)*$'),
  enabled boolean not null default false,
  configuration jsonb not null default '{}'::jsonb,
  reason text not null,
  approved_by uuid references app.users(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (tenant_id, key)
);

create trigger tenants_set_updated_at
before update on app.tenants
for each row execute function app.set_updated_at();

create trigger profiles_set_updated_at
before update on app.profiles
for each row execute function app.set_updated_at();

create trigger memberships_set_updated_at
before update on app.tenant_memberships
for each row execute function app.set_updated_at();

create trigger product_offers_set_updated_at
before update on app.product_offers
for each row execute function app.set_updated_at();

create trigger product_features_set_updated_at
before update on app.product_features
for each row execute function app.set_updated_at();

create trigger entitlements_set_updated_at
before update on app.entitlements
for each row execute function app.set_updated_at();

create trigger feature_flags_set_updated_at
before update on app.feature_flags
for each row execute function app.set_updated_at();

commit;

