'use client'

import * as React from 'react'
import { Panel } from '../panel'
import { oracle, OracleRequestError, type SourcesAdmin } from './oracle-client'
import type { PlatformStatus } from '@/lib/auth/config'

const fdate = (s: string | null) => (s ? new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')

/** Staff-only source register: what is approved, what is in review, what is stale; ingest and review from here. */
export function SourcesPanel({ platform, notify }: { platform: PlatformStatus; notify: (t: string) => void }) {
  const [data, setData] = React.useState<SourcesAdmin | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)
  const load = React.useCallback(() => { if (!platform.oracle) return; oracle.sources().then(setData).catch((e) => setError(e instanceof OracleRequestError ? `${e.code}: ${e.message}` : String(e))) }, [platform.oracle])
  React.useEffect(load, [load])
  if (!platform.oracle) return <Panel title="Sources" description="Server storage is not configured"><div className="tx-note">The source register lists every document version Prop Oracle may cite, with its approval state, review date and chunk count. Staff roles ingest and approve from here once the platform is configured.</div></Panel>
  if (error) return <Panel title="Sources" description="Staff access"><p className="negative" role="alert">{error}</p><p className="tx-body-copy">Your membership role must be support, researcher, compliance, admin or owner. Promote a member with the seed script (ORACLE_OWNER_CLERK_USER_ID) or an admin update to tenant_memberships.</p></Panel>
  const review = async (id: string, decision: 'approve' | 'reject') => { const rationale = prompt(`${decision === 'approve' ? 'Approval' : 'Rejection'} rationale (min 8 characters)`); if (!rationale) return; setBusy(true); try { await oracle.reviewSource({ source_version_id: id, decision, rationale, role: 'compliance' }); notify(`Version ${decision}d.`); load() } catch (e) { setError((e as Error).message) } finally { setBusy(false) } }
  const health = data?.health as { approved_current_chunks?: number; stale_critical_sources?: number; latest_successful_ingestion?: string | null } | null
  return (
    <div className="tx-sources">
      <div className="tx-stats">{[['Approved current chunks', health?.approved_current_chunks ?? '—'], ['Stale critical sources', health?.stale_critical_sources ?? '—'], ['Last ingestion', health?.latest_successful_ingestion ? fdate(health.latest_successful_ingestion) : '—'], ['Your role', data?.role || '—']].map(([k, v]) => <div className="tx-stat" key={String(k)}><div><span>{k}</span></div><strong>{String(v)}</strong></div>)}</div>
      <Panel title="Source register" description="Every version Prop Oracle may cite. Approved versions are immutable; changes are new versions.">
        <div className="tx-table-wrap"><table><thead><tr><th>Document</th><th>Domain</th><th>Version</th><th>Status</th><th>Chunks</th><th>Review by</th><th>Flags</th><th></th></tr></thead><tbody>{(data?.versions || []).map((v) => <tr key={v.id}><td><strong>{v.title}</strong><small className="mono"> {v.canonical_key}</small></td><td>{v.domain}</td><td className="mono">{v.version_label}</td><td><span className={`tx-badge ${v.status === 'approved' ? '' : 'amber'}`}>{v.status}</span>{v.last_job?.status === 'failed' && <small className="negative"> ingest failed</small>}</td><td className="mono">{v.chunk_count}</td><td className={`mono ${v.review_by && new Date(v.review_by) < new Date() ? 'negative' : ''}`}>{fdate(v.review_by)}</td><td className="mono">{[v.critical ? 'critical' : null, v.synthetic ? 'synthetic' : null, v.customer_visible ? null : 'internal', ...v.allowed_modes].filter(Boolean).join(' · ')}</td><td>{(v.status === 'in_review' || v.status === 'pending') && <span className="tx-answer-actions"><button type="button" className="tx-text-button" disabled={busy} onClick={() => review(v.id, 'approve')}>Approve</button><button type="button" className="tx-text-button" disabled={busy} onClick={() => review(v.id, 'reject')}>Reject</button></span>}</td></tr>)}</tbody></table></div>
      </Panel>
      <Panel title="Ingest a document" description="Markdown or plain text. Registered pending, chunked and embedded, then it waits for a different reviewer.">
        <form className="tx-form-fields" onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true); try { const r = await oracle.ingest({ register: { canonical_key: String(f.get('key')), title: String(f.get('title')), domain: String(f.get('domain')), authority: String(f.get('authority')), source_url: String(f.get('url') || '') || null, review_days: Number(f.get('review_days') || 0), critical: f.get('critical') === 'on', allowed_modes: String(f.get('modes')).split(',').map((s) => s.trim()).filter(Boolean) }, content: String(f.get('content')) }); notify(`Ingested ${r.chunks} chunks · ${r.status}`); (e.target as HTMLFormElement).reset(); load() } catch (err) { setError((err as Error).message) } finally { setBusy(false) } }}>
          <div className="tx-field-row"><label>Canonical key<input name="key" placeholder="firm-rules-topstep" required /></label><label>Title<input name="title" placeholder="Topstep · Trading rules" required /></label></div>
          <div className="tx-field-row"><label>Domain<select name="domain" defaultValue="firm_rules">{['product', 'support', 'onboarding', 'firm_rules', 'algorithm', 'evidence', 'compliance', 'education'].map((d) => <option key={d}>{d}</option>)}</select></label><label>Authority<select name="authority" defaultValue="primary"><option>primary</option><option>secondary</option></select></label></div>
          <div className="tx-field-row"><label>Source URL<input name="url" type="url" placeholder="https://…" /></label><label>Review window (days, 0 = none)<input name="review_days" type="number" min="0" defaultValue={7} /></label></div>
          <div className="tx-field-row"><label>Allowed modes<input name="modes" defaultValue="RULES,CSM" /></label><label className="tx-checkbox-label"><input name="critical" type="checkbox" defaultChecked /> Critical (requires review date; stale means abstain)</label></div>
          <label>Content<textarea name="content" rows={8} required placeholder="# Heading&#10;&#10;Paste the normalized text of the official document…" /></label>
          <button className="tx-button primary" disabled={busy}>{busy ? 'Working…' : 'Register and ingest'}</button>
        </form>
      </Panel>
    </div>
  )
}
