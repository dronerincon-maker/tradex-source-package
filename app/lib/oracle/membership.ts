import { type AppClient } from '@/lib/supabase/server'
import { rpc } from './db'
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

/** Resolve the member's tenant: the requested one if they belong to it, else their first. */
export async function resolveTenant(sb: AppClient, viewer: Viewer, requested: string | null): Promise<{ userId: string; membership: Membership; memberships: Membership[] }> {
  const { userId, memberships } = await ensureUserAndMemberships(sb, viewer)
  if (memberships.length === 0) throw new OracleError(403, 'NO_TENANT_MEMBERSHIP', 'No active tenant membership was found for this user')
  const membership = requested ? memberships.find((m) => m.tenant_id === requested) : memberships[0]
  if (!membership) throw new OracleError(403, 'UNAUTHORIZED_TENANT', 'Active tenant membership was not found')
  return { userId, membership, memberships }
}

export const STAFF_ROLES = ['support', 'researcher', 'compliance', 'admin', 'owner']
export const SOURCE_MANAGER_ROLES = ['researcher', 'compliance', 'admin', 'owner']
