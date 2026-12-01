import { errorResponse, json, oracleContext } from '@/lib/oracle/http'
import { many } from '@/lib/oracle/db'

export const runtime = 'nodejs'

/** The firm-rules library the member can see: supported firms, approved current snapshots, normalized rules. RLS decides visibility. */
export async function GET() {
  try {
    const ctx = await oracleContext()
    const firms = await many<{ id: string; slug: string; name: string; official_domain: string | null; status: string }>(ctx.sb.from('firms').select('id,slug,name,official_domain,status').order('name'))
    const snapshots = await many<Record<string, unknown> & { id: string; source_version_id: string }>(ctx.sb.from('firm_rule_snapshots').select('id,firm_id,account_type,phase,status,effective_from,effective_to,timezone,currency,source_version_id').order('effective_from', { ascending: false }))
    const ids = snapshots.map((s) => s.id)
    const rules = ids.length ? await many<Record<string, unknown> & { snapshot_id: string }>(ctx.sb.from('firm_rules').select('snapshot_id,rule_key,name,rule_type,value_numeric,value_numeric_secondary,value_boolean,value_text,unit,window,instrument_scope,locator').in('snapshot_id', ids).order('rule_key')) : []
    const versionIds = [...new Set(snapshots.map((s) => s.source_version_id))]
    const versions = versionIds.length ? await many<{ id: string; review_by: string | null; source_url: string | null }>(ctx.sb.from('source_versions').select('id,review_by,source_url').in('id', versionIds)) : []
    const byVersion = new Map(versions.map((v) => [v.id, v]))
    return json({
      firms,
      snapshots: snapshots.map((s) => ({ ...s, review_by: byVersion.get(s.source_version_id)?.review_by ?? null, source_url: byVersion.get(s.source_version_id)?.source_url ?? null, rules: rules.filter((r) => r.snapshot_id === s.id) })),
    })
  } catch (error) {
    return errorResponse(error)
  }
}
