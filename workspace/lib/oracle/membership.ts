import { serviceSupabase, type AppClient } from '@/lib/supabase/server'
import { many, rpc } from './db'
import { OracleError } from './errors'
import type { Viewer } from '@/lib/auth/server'

export type Membership = { tenant_id: string; tenant_slug: string; tenant_name: string; role: string }

export const DEFAULT_TENANT_SLUG = process.env.ORACLE_DEFAULT_TENANT_SLUG?.trim() || 'tradexlabs-members'

/**
 * Registers the Clerk user in app.users (idempotent) and returns their active
 * memberships. Runs as the member, so RLS applies.
 */
export async function ensureUserAndMemberships(sb: AppClient, viewer: Viewer): Promise<{ userId: string; memberships: Membership[] }> {
  const userId = await rpc<string>(sb, 'ensure_user', { p_email: viewer.email, p_display_name: viewer.name })
  const memberships = await rpc<Membership[]>(sb, 'my_memberships', {})
  return { userId, memberships: memberships || [] }
}

/**
 * First sign-in bootstrap: every authenticated member joins the default tenant
 * as `member`. Uses the service role because membership inserts are admin-only
 * under RLS; the caller has already been authenticated by Clerk.
 */
export async function bootstrapDefaultMembership(userId: string): Promise<Membership | null> {
  let svc: AppClient
  try { svc = serviceSupabase() } catch { return null }
  const tenants = await many<{ id: string; slug: string; name: string }>(svc.from('tenants').select('id,slug,name').eq('slug', DEFAULT_TENANT_SLUG).limit(1))
  const tenant = tenants[0]
  if (!tenant) throw new OracleError(503, 'TENANT_NOT_SEEDED', `Default tenant "${DEFAULT_TENANT_SLUG}" does not exist. Run pnpm oracle:seed.`)
  const { error } = await svc.from('tenant_memberships').upsert({ tenant_id: tenant.id, user_id: userId, role: 'member', status: 'active', joined_at: new Date().toISOString() }, { onConflict: 'tenant_id,user_id', ignoreDuplicates: true })
  if (error) throw new OracleError(502, 'MEMBERSHIP_BOOTSTRAP_FAILED', error.message)
  return { tenant_id: tenant.id, tenant_slug: tenant.slug, tenant_name: tenant.name, role: 'member' }
}

/** Resolve the member's tenant: the requested one if they belong to it, else their first. */
export async function resolveTenant(sb: AppClient, viewer: Viewer, requested: string | null): Promise<{ userId: string; membership: Membership; memberships: Membership[] }> {
  let { userId, memberships } = await ensureUserAndMemberships(sb, viewer)
  if (memberships.length === 0) {
    const created = await bootstrapDefaultMembership(userId)
    memberships = created ? [created] : []
  }
  if (memberships.length === 0) throw new OracleError(403, 'NO_TENANT_MEMBERSHIP', 'No active tenant membership was found for this user')
  const membership = requested ? memberships.find((m) => m.tenant_id === requested) : memberships[0]
  if (!membership) throw new OracleError(403, 'UNAUTHORIZED_TENANT', 'Active tenant membership was not found')
  return { userId, membership, memberships }
}

export const STAFF_ROLES = ['support', 'researcher', 'compliance', 'admin', 'owner']
export const SOURCE_MANAGER_ROLES = ['researcher', 'compliance', 'admin', 'owner']
