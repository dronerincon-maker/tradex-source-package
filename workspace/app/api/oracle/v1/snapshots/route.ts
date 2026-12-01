import { errorResponse, json, oracleContext, readJson } from '@/lib/oracle/http'
import { many } from '@/lib/oracle/db'
import { OracleError } from '@/lib/oracle/errors'
import { requireUuid } from '@/lib/oracle/validation'

export const runtime = 'nodejs'

const num = (v: unknown, field: string, integer = false): number | null => {
  if (v === undefined || v === null || v === '') return null
  const n = Number(v)
  if (!Number.isFinite(n) || (integer && !Number.isInteger(n))) throw new OracleError(400, 'INVALID_REQUEST', `${field} must be a ${integer ? 'whole ' : ''}number`)
  return n
}

/** Customer-entered account snapshot. Source type is fixed; nothing here is synthetic. */
export async function POST(request: Request) {
  try {
    const body = (await readJson(request)) as Record<string, unknown>
    const ctx = await oracleContext()
    const accountId = requireUuid(body.account_id, 'account_id')
    const currency = typeof body.currency === 'string' && /^[A-Z]{3}$/.test(body.currency) ? body.currency : 'USD'
    const rows = await many<{ id: string; captured_at: string }>(ctx.sb.from('account_snapshots').insert({
      account_id: accountId, tenant_id: ctx.membership.tenant_id, captured_at: new Date().toISOString(), source_type: 'customer_entered', source_reference: 'workspace-manual-entry', currency,
      balance: num(body.balance, 'balance'), equity: num(body.equity, 'equity'), daily_pnl: num(body.daily_pnl, 'daily_pnl'), trailing_drawdown_level: num(body.trailing_drawdown_level, 'trailing_drawdown_level'), open_positions_count: num(body.open_positions_count, 'open_positions_count', true), synthetic: false,
    }).select('id,captured_at'))
    return json(rows[0], 201)
  } catch (error) {
    return errorResponse(error)
  }
}
