import { answerOracleQuery } from '@/lib/oracle/oracle'
import { errorResponse, json, oracleContext, readJson } from '@/lib/oracle/http'
import { STAFF_ROLES } from '@/lib/oracle/membership'

export const runtime = 'nodejs'
export const maxDuration = 60

/** POST /api/oracle/v1/query — the evidence-bound answer pipeline. */
export async function POST(request: Request) {
  try {
    const body = (await readJson(request)) as { tenant_id?: string }
    const ctx = await oracleContext(typeof body?.tenant_id === 'string' ? body.tenant_id : null)
    const includeSynthetic = ctx.config.includeSyntheticForStaff && STAFF_ROLES.includes(ctx.membership.role)
    const result = await answerOracleQuery(ctx.config, ctx.sb, ctx.viewer, { ...body, tenant_id: ctx.membership.tenant_id }, { includeSynthetic })
    return json(result)
  } catch (error) {
    return errorResponse(error)
  }
}
