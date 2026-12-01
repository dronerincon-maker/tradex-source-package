import { errorResponse, json, memberContext, readJson } from '@/lib/oracle/http'
import { many, rpc } from '@/lib/oracle/db'
import { OracleError } from '@/lib/oracle/errors'
import { SOURCE_MANAGER_ROLES, STAFF_ROLES } from '@/lib/oracle/membership'
import { requireString, requireUuid } from '@/lib/oracle/validation'

export const runtime = 'nodejs'

/** Staff view of the source register. Member token, so RLS enforces the role. */
export async function GET() {
  try {
    const ctx = await memberContext()
    if (!STAFF_ROLES.includes(ctx.membership.role)) throw new OracleError(403, 'STAFF_ROLE_REQUIRED', 'A staff role is required')
    const versions = await many<Record<string, unknown> & { id: string; document_id: string }>(ctx.sb.from('source_versions').select('id,document_id,version_label,status,critical,synthetic,customer_visible,allowed_modes,effective_from,review_by,approved_at,source_url,content_sha256,created_at').order('created_at', { ascending: false }).limit(200))
    const docIds = [...new Set(versions.map((v) => v.document_id))]
    const docs = docIds.length ? await many<{ id: string; canonical_key: string; title: string; domain: string; authority: string; sensitivity: string }>(ctx.sb.from('source_documents').select('id,canonical_key,title,domain,authority,sensitivity').in('id', docIds)) : []
    const byDoc = new Map(docs.map((d) => [d.id, d]))
    const ids = versions.map((v) => v.id)
    const chunkCounts = ids.length ? await many<{ source_version_id: string }>(ctx.sb.from('source_chunks').select('source_version_id').in('source_version_id', ids)) : []
    const counts = new Map<string, number>()
    for (const c of chunkCounts) counts.set(c.source_version_id, (counts.get(c.source_version_id) || 0) + 1)
    const jobs = ids.length ? await many<{ source_version_id: string; status: string; finished_at: string | null; error_message: string | null; created_at: string }>(ctx.sb.from('ingestion_jobs').select('source_version_id,status,finished_at,error_message,created_at').in('source_version_id', ids).order('created_at', { ascending: false })) : []
    const lastJob = new Map<string, (typeof jobs)[number]>()
    for (const j of jobs) if (!lastJob.has(j.source_version_id)) lastJob.set(j.source_version_id, j)
    const health = await rpc(ctx.sb, 'oracle_healthcheck', {}).catch(() => null)
    return json({ role: ctx.membership.role, health, versions: versions.map((v) => ({ ...v, ...(byDoc.get(v.document_id) || {}), id: v.id, chunk_count: counts.get(v.id) || 0, last_job: lastJob.get(v.id) ? { status: lastJob.get(v.id)!.status, finished_at: lastJob.get(v.id)!.finished_at, error_message: lastJob.get(v.id)!.error_message } : null })) })
  } catch (error) {
    return errorResponse(error)
  }
}

/** Approve or reject a version as the signed-in reviewer. Author/reviewer separation and the approval record are enforced by 0008. */
export async function POST(request: Request) {
  try {
    const body = (await readJson(request)) as Record<string, unknown>
    const ctx = await memberContext()
    if (!SOURCE_MANAGER_ROLES.includes(ctx.membership.role)) throw new OracleError(403, 'SOURCE_MANAGER_ROLE_REQUIRED', 'A researcher, compliance, admin or owner role is required')
    const versionId = requireUuid(body.source_version_id, 'source_version_id')
    const decision = requireString(body.decision, 'decision', 6, 7)
    if (decision !== 'approve' && decision !== 'reject') throw new OracleError(400, 'INVALID_REQUEST', 'decision must be approve or reject')
    const rationale = requireString(body.rationale, 'rationale', 8, 2000)
    const role = requireString(body.role ?? 'compliance', 'role', 3, 20)
    if (!['product', 'research', 'compliance', 'support', 'engineering'].includes(role)) throw new OracleError(400, 'INVALID_REQUEST', 'role is invalid')
    const { error: apError } = await ctx.sb.from('source_approvals').insert({ source_version_id: versionId, decision, reviewer_user_id: ctx.userId, review_role: role, rationale })
    if (apError) throw new OracleError(apError.code === '23514' ? 409 : 502, 'APPROVAL_REJECTED', apError.message)
    const update = decision === 'approve' ? { status: 'approved', approved_at: new Date().toISOString(), approved_by: ctx.userId } : { status: 'rejected' }
    const { error } = await ctx.sb.from('source_versions').update(update).eq('id', versionId).select('id').single()
    if (error) throw new OracleError(error.code === '23514' ? 409 : 502, 'STATUS_TRANSITION_REJECTED', error.message)
    return json({ ok: true, status: update.status })
  } catch (error) {
    return errorResponse(error)
  }
}
