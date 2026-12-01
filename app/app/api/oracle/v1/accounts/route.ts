import { errorResponse, json, memberContext, readJson } from '@/lib/oracle/http'
import { many } from '@/lib/oracle/db'
import { OracleError } from '@/lib/oracle/errors'
import { createHash } from 'node:crypto'

export const runtime = 'nodejs'

/** Create an account reference. The external reference is stored only as a hash. */
export async function POST(request: Request) {
  try {
    const body = (await readJson(request)) as { label?: string; firm_id?: string | null; account_type?: string | null; phase?: string | null }
    const ctx = await memberContext()
    const label = typeof body.label === 'string' ? body.label.trim() : ''
    if (!label || label.length > 120) throw new OracleError(400, 'INVALID_REQUEST', 'label is required (max 120 characters)')
    const clean = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 60) : null)
    const rows = await many<{ id: string }>(ctx.sb.from('accounts').insert({ tenant_id: ctx.membership.tenant_id, owner_user_id: ctx.userId, firm_id: typeof body.firm_id === 'string' ? body.firm_id : null, external_reference_hash: createHash('sha256').update(`${ctx.userId}:${label}`).digest('hex'), account_type: clean(body.account_type), phase: clean(body.phase), status: 'active', consent_scope: ['customer_entered'] }).select('id'))
    return json({ id: rows[0]?.id, label }, 201)
  } catch (error) {
    return errorResponse(error)
  }
}
