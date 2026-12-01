'use client'

import * as React from 'react'
import { Panel } from '../panel'
import { oracle, OracleRequestError, type RulesLibrary } from './oracle-client'
import type { PlatformStatus } from '@/lib/auth/config'

const fdate = (s: string | null) => (s ? new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')

/** What the firm-rule library holds today, honestly: supported firms with approved captures, and pending firms with none. */
export function RulesPanel({ platform }: { platform: PlatformStatus }) {
  const [lib, setLib] = React.useState<RulesLibrary | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  React.useEffect(() => { if (!platform.oracle) return; oracle.rules().then(setLib).catch((e) => setError(e instanceof OracleRequestError ? `${e.code}: ${e.message}` : String(e))) }, [platform.oracle])
  if (!platform.oracle) return <Panel title="Firm rules" description="Server storage is not configured"><div className="tx-note">Firm rules are stored as approved, dated captures of each firm's own documents, normalized into thresholds Prop Oracle can compare deterministically. Configure the platform to load the library. Until a capture is approved for a firm, the Oracle abstains on that firm rather than answering from memory.</div></Panel>
  const supported = (lib?.firms || []).filter((f) => f.status === 'supported')
  const pending = (lib?.firms || []).filter((f) => f.status !== 'supported')
  return (
    <div className="tx-rules">
      {error && <p className="negative" role="alert">{error}</p>}
      {supported.map((f) => {
        const snaps = (lib?.snapshots || []).filter((s) => s.firm_id === f.id)
        return <Panel key={f.id} title={f.name} description={f.official_domain ? `Official domain ${f.official_domain}` : 'Development fixture'} action={<span className="tx-status"><i />{snaps.length ? 'Approved capture' : 'No approved capture'}</span>}>
          {snaps.length === 0 && <div className="tx-empty"><strong>No approved rule snapshot.</strong><p>The Oracle abstains on this firm until a dated capture is approved.</p></div>}
          {snaps.map((s) => <div key={s.id} className="tx-snapshot"><div className="tx-snapshot-head"><span className="mono">{s.account_type} · {s.phase} · {s.timezone}{s.currency ? ` · ${s.currency}` : ''}</span><span className="mono">effective {fdate(s.effective_from)}{s.effective_to ? ` to ${fdate(s.effective_to)}` : ''} · review by {fdate(s.review_by)}{s.review_by && new Date(s.review_by) < new Date() ? ' · STALE' : ''}</span></div>
            <div className="tx-table-wrap"><table><thead><tr><th>Rule</th><th>Type</th><th>Value</th><th>Window</th><th>Locator</th></tr></thead><tbody>{s.rules.map((r) => <tr key={r.rule_key}><td><strong>{r.name}</strong><small className="mono"> {r.rule_key}</small></td><td>{r.rule_type.replace('_', ' ')}</td><td className="mono">{r.value_text ?? (r.value_boolean !== null && r.value_boolean !== undefined ? String(r.value_boolean) : `${r.value_numeric ?? ''}${r.value_numeric_secondary !== null && r.value_numeric_secondary !== undefined ? ` to ${r.value_numeric_secondary}` : ''} ${r.unit || ''}`)}</td><td>{r.window || '—'}</td><td className="tx-muted">{r.locator}{s.source_url && <> · <a href={s.source_url} target="_blank" rel="noreferrer">source</a></>}</td></tr>)}</tbody></table></div></div>)}
        </Panel>
      })}
      <Panel title="Firms without an approved capture" description="Named in TradeX materials; no dated rule capture with a source URL and hash has been approved yet">
        <div className="tx-table-wrap"><table><thead><tr><th>Firm</th><th>Official domain</th><th>Status</th></tr></thead><tbody>{pending.map((f) => <tr key={f.id}><td>{f.name}</td><td className="mono">{f.official_domain || '—'}</td><td><span className="tx-badge amber">{f.status}</span></td></tr>)}</tbody></table></div>
        <div className="tx-note">Capture procedure: save the firm's official page or document, record the URL, retrieval time, effective date, account type, phase, timezone and currency, normalize each rule into the library, have a second person compare it with the source, and approve with a short review window. Forum posts, affiliate pages and memory are never rule authority.</div>
      </Panel>
    </div>
  )
}
