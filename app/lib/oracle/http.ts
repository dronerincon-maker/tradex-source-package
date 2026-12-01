import { NextResponse } from 'next/server'
import { getViewer, type Viewer } from '@/lib/auth/server'
import { memberConfigured, oracleConfigured } from '@/lib/auth/config'
import { userSupabase, type AppClient } from '@/lib/supabase/server'
import { loadOracleConfig, type OracleConfig } from './config'
import { asOracleError, OracleError } from './errors'
import { resolveTenant, type Membership } from './membership'

export type OracleContext = { viewer: Viewer; sb: AppClient; config: OracleConfig; userId: string; membership: Membership; memberships: Membership[] }

const noStore = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) => NextResponse.json(body, { status, headers: { ...noStore, ...headers } })

export function errorResponse(error: unknown) {
  const e = asOracleError(error)
  const production = process.env.NODE_ENV === 'production' || process.env.ORACLE_ENVIRONMENT === 'production'
  const hide = production && e.status >= 500
  console.error(JSON.stringify({ level: 'error', service: 'prop-oracle', code: e.code, status: e.status, message: e.message }))
  return json({ error: { code: e.code, message: hide ? 'The service could not complete the request.' : e.message, ...(hide ? {} : e.details === undefined ? {} : { details: e.details }) } }, e.status)
}

export async function readJson(request: Request, maxBytes = 65536): Promise<unknown> {
  const text = await request.text()
  if (text.length > maxBytes) throw new OracleError(413, 'REQUEST_TOO_LARGE', 'Request body is too large')
  if (!text) return {}
  try { return JSON.parse(text) } catch { throw new OracleError(400, 'INVALID_JSON', 'Request body must be valid JSON') }
}

/** Authenticated member context. Fails closed when any provider is missing. */
export async function memberContext(requestedTenant: string | null = null): Promise<OracleContext> {
  if (!memberConfigured) throw new OracleError(503, 'ORACLE_NOT_CONFIGURED', 'Prop Oracle is not configured on this deployment')
  const viewer = await getViewer()
  if (!viewer?.token) throw new OracleError(401, 'UNAUTHENTICATED', 'Sign in to use Prop Oracle')
  const sb = userSupabase(viewer.token)
  const config = loadOracleConfig()
  const { userId, membership, memberships } = await resolveTenant(sb, viewer, requestedTenant)
  return { viewer, sb, config, userId, membership, memberships }
}

/** Only evidence answers require model-provider credentials. Member CRUD and source review do not. */
export async function oracleContext(requestedTenant: string | null = null): Promise<OracleContext> {
  const ctx = await memberContext(requestedTenant)
  if (!oracleConfigured) throw new OracleError(503, 'ORACLE_NOT_CONFIGURED', 'Prop Oracle model providers are not configured')
  return ctx
}

export const idempotencyKey = (request: Request) => request.headers.get('idempotency-key')
