import { errorResponse, json, oracleContext } from '@/lib/oracle/http'
import { many, rpc } from '@/lib/oracle/db'

export const runtime = 'nodejs'

/** Who am I, which tenant, which firms/accounts/snapshots can I pick from. Feeds the Oracle panel's filters. */
export async function GET() {
  try {
    const ctx = await oracleContext()
    const [firms, accounts, snapshots, health] = await Promise.all([
      many<{ id: string; slug: string; name: string; status: string }>(ctx.sb.from('firms').select('id,slug,name,status').order('name')),
      many<{ id: string; firm_id: string | null; account_type: string | null; phase: string | null; status: string; external_reference_hash: string | null; created_at: string }>(ctx.sb.from('accounts').select('id,firm_id,account_type,phase,status,external_reference_hash,created_at').eq('tenant_id', ctx.membership.tenant_id).order('created_at', { ascending: false })),
      many<{ id: string; account_id: string; captured_at: string; source_type: string; currency: string | null; balance: number | null; equity: number | null; daily_pnl: number | null; trailing_drawdown_level: number | null; open_positions_count: number | null; synthetic: boolean }>(ctx.sb.from('account_snapshots').select('id,account_id,captured_at,source_type,currency,balance,equity,daily_pnl,trailing_drawdown_level,open_positions_count,synthetic').eq('tenant_id', ctx.membership.tenant_id).order('captured_at', { ascending: false }).limit(50)),
      ['support', 'researcher', 'compliance', 'admin', 'owner'].includes(ctx.membership.role) ? rpc(ctx.sb, 'oracle_healthcheck', {}).catch(() => null) : Promise.resolve(null),
    ])
    return json({ user_id: ctx.userId, name: ctx.viewer.name, email: ctx.viewer.email, tenant: ctx.membership, memberships: ctx.memberships, allowed_modes: ctx.config.allowedModes, firms, accounts, snapshots, health, freshness_seconds: ctx.config.accountFreshnessSeconds })
  } catch (error) {
    return errorResponse(error)
  }
}
