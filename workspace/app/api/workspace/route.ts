import { getViewer } from '@/lib/auth/server'
import { supabaseReady, userSupabase } from '@/lib/supabase/server'
import { errorResponse, json, readJson } from '@/lib/oracle/http'
import { OracleError } from '@/lib/oracle/errors'
import { ensureUserAndMemberships } from '@/lib/oracle/membership'

export const runtime = 'nodejs'

/**
 * Per-member workspace state (journal, checklist, setup). Mirrors the
 * localStorage document the client already validates; the server stores it
 * opaquely under RLS. Returns 404-shaped "not configured" in preview mode so
 * the client keeps localStorage as the source of truth.
 */
async function context() {
  if (!supabaseReady()) throw new OracleError(404, 'NOT_CONFIGURED', 'Server storage is not configured')
  const viewer = await getViewer()
  if (!viewer?.token) throw new OracleError(401, 'UNAUTHENTICATED', 'Sign in to sync your workspace')
  const sb = userSupabase(viewer.token)
  const { userId } = await ensureUserAndMemberships(sb, viewer)
  return { sb, userId, viewer }
}

export async function GET() {
  try {
    const { sb, userId, viewer } = await context()
    const { data, error } = await sb.from('workspace_state').select('mode,data,updated_at').eq('user_id', userId).maybeSingle()
    if (error) throw new OracleError(502, 'SUPABASE_ERROR', error.message)
    return json({ user_id: userId, name: viewer.name, email: viewer.email, state: data ?? null })
  } catch (error) {
    return errorResponse(error)
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await readJson(request, 512 * 1024)) as { mode?: string; data?: unknown }
    if (!body || typeof body !== 'object' || !body.data || typeof body.data !== 'object') throw new OracleError(400, 'INVALID_REQUEST', 'data must be an object')
    const mode = body.mode === 'demo' ? 'demo' : 'personal'
    const { sb, userId } = await context()
    const { error } = await sb.from('workspace_state').upsert({ user_id: userId, mode, data: body.data, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
    if (error) throw new OracleError(502, 'SUPABASE_ERROR', error.message)
    return json({ ok: true })
  } catch (error) {
    return errorResponse(error)
  }
}
