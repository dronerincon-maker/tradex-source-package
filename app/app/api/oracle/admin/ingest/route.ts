import { errorResponse, json, memberContext, readJson } from '@/lib/oracle/http'
import { OracleError } from '@/lib/oracle/errors'
import { SOURCE_MANAGER_ROLES } from '@/lib/oracle/membership'
import { serviceSupabase } from '@/lib/supabase/server'
import { ensureSystemUsers, ingestVersion, registerSource } from '@/lib/oracle/ingest'
import { requireString, requireUuid, DOMAINS } from '@/lib/oracle/validation'

export const runtime = 'nodejs'
export const maxDuration = 120

/**
 * Staff-only ingestion. The role is checked with the MEMBER token (RLS-backed),
 * and only then does the service role chunk, embed and store. The version stays
 * pending/in_review; approval is a separate, separately-authored step.
 */
export async function POST(request: Request) {
  try {
    const body = (await readJson(request, 2 * 1024 * 1024)) as { source_version_id?: string; register?: Record<string, unknown>; content?: string }
    const ctx = await memberContext()
    if (!SOURCE_MANAGER_ROLES.includes(ctx.membership.role)) throw new OracleError(403, 'SOURCE_MANAGER_ROLE_REQUIRED', 'A researcher, compliance, admin or owner role is required')
    const content = requireString(body.content, 'content', 1, 1_500_000)
    const svc = serviceSupabase()
    await ensureSystemUsers(svc)
    let versionId: string
    let status = 'pending'
    if (body.source_version_id) {
      versionId = requireUuid(body.source_version_id, 'source_version_id')
      const { data: visibleVersion, error: visibilityError } = await ctx.sb.from('source_versions').select('id,status').eq('id', versionId).single()
      if (visibilityError || !visibleVersion) throw new OracleError(403, 'SOURCE_ACCESS_DENIED', 'Source is unavailable to this reviewer')
    } else {
      const r = body.register || {}
      const domain = requireString(r.domain, 'register.domain', 3, 20)
      if (!(DOMAINS as readonly string[]).includes(domain)) throw new OracleError(400, 'INVALID_REQUEST', 'register.domain is invalid')
      const authority = requireString(r.authority ?? 'primary', 'register.authority', 6, 20)
      if (!['primary', 'secondary', 'customer_supplied', 'synthetic'].includes(authority)) throw new OracleError(400, 'INVALID_REQUEST', 'register.authority is invalid')
      const reviewDays = Number(r.review_days ?? 0)
      const reg = await registerSource(svc, {
        tenantId: null, canonicalKey: requireString(r.canonical_key, 'register.canonical_key', 3, 120), title: requireString(r.title, 'register.title', 3, 200), domain, authority: authority as 'primary', sensitivity: 'public',
        versionLabel: typeof r.version_label === 'string' && r.version_label ? r.version_label : new Date().toISOString().slice(0, 10), content, sourceUrl: typeof r.source_url === 'string' ? r.source_url : null,
        effectiveFrom: new Date().toISOString(), reviewBy: reviewDays > 0 ? new Date(Date.now() + reviewDays * 86400000).toISOString() : null,
        allowedModes: Array.isArray(r.allowed_modes) ? (r.allowed_modes as string[]) : ['CSM', 'RULES', 'EDUCATION'], critical: Boolean(r.critical), synthetic: Boolean(r.synthetic), customerVisible: r.customer_visible !== false, createdBy: ctx.userId,
      })
      versionId = reg.versionId
      status = reg.status
      if (reg.existed && reg.status === 'approved') return json({ version_id: versionId, chunks: 0, status, note: 'An approved version with identical content already exists.' })
    }
    const { chunks } = await ingestVersion(svc, versionId, content)
    return json({ version_id: versionId, chunks, status: status === 'pending' ? 'in_review' : status }, 201)
  } catch (error) {
    return errorResponse(error)
  }
}
