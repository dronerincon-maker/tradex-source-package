'use client'

import * as React from 'react'
import { Plus, RefreshCw } from 'lucide-react'
import { Panel } from '../panel'
import { oracle, OracleRequestError, type OracleMe } from './oracle-client'
import type { PlatformStatus } from '@/lib/auth/config'

const money = (v: number | null) => (v === null || v === undefined ? '—' : `${v < 0 ? '−' : ''}$${Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: 2 })}`)
const when = (s: string) => new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Account references + customer-entered snapshots. Nothing here connects to a broker; every number is typed by the member. */
export function AccountsPanel({ platform, notify }: { platform: PlatformStatus; notify: (t: string) => void }) {
  const ready = platform.oracle
  const [me, setMe] = React.useState<OracleMe | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [account, setAccount] = React.useState('')
  const load = React.useCallback(() => { if (!ready) return; oracle.me().then((m) => { setMe(m); setAccount((a) => a || m.accounts[0]?.id || '') }).catch((e) => setError(e instanceof OracleRequestError ? `${e.code}: ${e.message}` : String(e))) }, [ready])
  React.useEffect(load, [load])
  if (!ready) return <Panel title="Accounts" description="Server storage is not configured"><div className="tx-note">Account references and snapshots are stored in Supabase under your sign-in. Configure the platform (see Prop Oracle → Platform status) to use this page. The Risk simulator and the journal keep working locally.</div></Panel>
  const firmName = (id: string | null) => me?.firms.find((f) => f.id === id)?.name || '—'
  return (
    <div className="tx-two-col">
      <Panel title="Account references" description="A label and the rules context Prop Oracle should use" action={<button type="button" className="tx-icon" aria-label="Refresh" onClick={load}><RefreshCw size={16} /></button>}>
        {error && <p className="negative" role="alert">{error}</p>}
        <div className="tx-table-wrap"><table><thead><tr><th>Account</th><th>Firm</th><th>Type · phase</th><th>Status</th></tr></thead><tbody>{(me?.accounts || []).map((a) => <tr key={a.id} className={a.id === account ? 'sel' : ''}><td><button className="tx-instrument" onClick={() => setAccount(a.id)}><span><strong>{a.id.slice(0, 8)}</strong><small>{when(a.created_at)}</small></span></button></td><td>{firmName(a.firm_id)}</td><td>{a.account_type || '—'} · {a.phase || '—'}</td><td><span className="tx-badge">{a.status}</span></td></tr>)}</tbody></table>{me && me.accounts.length === 0 && <div className="tx-empty"><strong>No account references yet.</strong><p>Add one below. The external account number is never stored; only a hash of your label.</p></div>}</div>
        <form className="tx-form-fields" style={{ marginTop: 18 }} onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); try { await oracle.createAccount({ label: String(f.get('label')), firm_id: String(f.get('firm') || '') || null, account_type: String(f.get('type') || ''), phase: String(f.get('phase') || '') }); (e.target as HTMLFormElement).reset(); notify('Account reference added.'); load() } catch (err) { setError((err as Error).message) } }}>
          <div className="tx-field-row"><label>Label<input name="label" placeholder="MFF 50K eval" required maxLength={120} /></label><label>Firm<select name="firm"><option value="">Not set</option>{(me?.firms || []).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label></div>
          <div className="tx-field-row"><label>Account type<input name="type" placeholder="evaluation" /></label><label>Phase<input name="phase" placeholder="phase_1" /></label></div>
          <button className="tx-button primary"><Plus size={15} /> Add account reference</button>
        </form>
      </Panel>
      <Panel title="Manual snapshot" description={`Customer-entered · fresh for ${Math.round((me?.freshness_seconds || 900) / 60)} minutes`}>
        <form className="tx-form-fields" onSubmit={async (e) => { e.preventDefault(); if (!account) { setError('Pick or add an account reference first.'); return } const f = new FormData(e.currentTarget); const v = (k: string) => { const s = String(f.get(k) || '').trim(); return s === '' ? null : Number(s) }; try { await oracle.createSnapshot({ account_id: account, currency: 'USD', balance: v('balance'), equity: v('equity'), daily_pnl: v('daily_pnl'), trailing_drawdown_level: v('tdd'), open_positions_count: v('open') }); (e.target as HTMLFormElement).reset(); notify('Snapshot recorded.'); load() } catch (err) { setError((err as Error).message) } }}>
          <label>Account<select value={account} onChange={(e) => setAccount(e.target.value)}><option value="">Select</option>{(me?.accounts || []).map((a) => <option key={a.id} value={a.id}>{a.id.slice(0, 8)} · {firmName(a.firm_id)} · {a.account_type || '—'}</option>)}</select></label>
          <div className="tx-field-row"><label>Balance ($)<input name="balance" type="number" step="0.01" /></label><label>Equity ($)<input name="equity" type="number" step="0.01" /></label></div>
          <div className="tx-field-row"><label>Daily P&L ($)<input name="daily_pnl" type="number" step="0.01" /></label><label>Trailing drawdown level ($)<input name="tdd" type="number" step="0.01" /></label></div>
          <label>Open positions<input name="open" type="number" min="0" step="1" /></label>
          <button className="tx-button primary">Record snapshot</button>
        </form>
        <div className="tx-table-wrap" style={{ marginTop: 18 }}><table><thead><tr><th>Captured</th><th>Account</th><th>Balance</th><th>Daily P&L</th><th>Source</th></tr></thead><tbody>{(me?.snapshots || []).slice(0, 12).map((s) => <tr key={s.id}><td>{when(s.captured_at)}</td><td className="mono">{s.account_id.slice(0, 8)}</td><td className="mono">{money(s.balance)}</td><td className={`mono ${(s.daily_pnl ?? 0) < 0 ? 'negative' : ''}`}>{money(s.daily_pnl)}</td><td><span className="tx-badge">{s.source_type.replace('_', ' ')}</span></td></tr>)}</tbody></table></div>
        <p className="tx-preview-note" style={{ textAlign: 'left' }}>Prop Oracle compares a snapshot with a stored rule only while it is inside the freshness window, and only with deterministic arithmetic shown in the answer.</p>
      </Panel>
    </div>
  )
}
