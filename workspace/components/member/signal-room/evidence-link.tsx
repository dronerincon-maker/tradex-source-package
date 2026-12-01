'use client'
import * as React from 'react'
import { ArrowRight, ChartNoAxesCombined, Download, Layers3 } from 'lucide-react'
import { SignalRoom } from './signal-room'
import { brief, download, type Receipt } from '@/lib/signal-room/model'
import { EVIDENCE_KEY, EVIDENCE_EVENT, readEvidence, mandateTicker, type WorkspaceRiskContext } from '@/lib/signal-room/context'
import './evidence-link.css'

function useEvidence() {
  const [receipts, setReceipts] = React.useState<Receipt[]>([])
  React.useEffect(() => {
    const refresh = () => { try { setReceipts(readEvidence(localStorage.getItem(EVIDENCE_KEY))) } catch { setReceipts([]) } }
    refresh()
    window.addEventListener('storage', refresh)
    window.addEventListener(EVIDENCE_EVENT, refresh)
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener(EVIDENCE_EVENT, refresh) }
  }, [])
  return receipts
}

export function WorkspaceEvidence({ onOpen }: { onOpen: (receipt?: Receipt) => void }) {
  const receipts = useEvidence()
  return <section className="sr-evidence-link" aria-label="Workspace chart evidence">
    <div className="sr-link-heading"><div><span>CHART EVIDENCE · BROWSER LOCAL</span><h3>Bring the chart into your session plan.</h3></div><Layers3 size={21}/></div>
    {receipts.length ? <div className="sr-link-receipts">{receipts.slice(0, 3).map(r => <button key={r.id} onClick={() => onOpen(r)}><span><b>{r.title}</b><small>{r.snapshot.source.toUpperCase()} · {r.snapshot.resolution} · {new Date(r.createdAt).toLocaleString()}</small></span><ArrowRight size={17}/></button>)}</div> : <p>Capture a chart and its invalidation in Signal Room. Your saved decisions appear here.</p>}
    <button className="tx-button" onClick={() => onOpen()}>Open chart intelligence <ArrowRight size={15}/></button>
  </section>
}

export function HedgeFundCharts({ workspaceContext, onUseTicker }: {
  workspaceContext?: WorkspaceRiskContext
  onUseTicker: (ticker: string) => void
}) {
  const receipts = useEvidence()
  const [open, setOpen] = React.useState(false)
  const [opened, setOpened] = React.useState(false)
  const [selected, setSelected] = React.useState('')
  const [initialEvidence, setInitialEvidence] = React.useState<Receipt>()
  const [notice, setNotice] = React.useState('')
  const attached = receipts.find(r => r.id === selected)
  const ticker = attached ? mandateTicker(attached) : null
  return <section className="sr-evidence-link" aria-label="Hedge Fund chart intelligence">
    <div className="sr-link-heading"><div><span>CHART INTELLIGENCE · SIGNAL ROOM</span><h3>Inspect the chart behind the thesis.</h3><p>TradingView tools, scenarios and evidence inside your research desk. No official MCP login required.</p></div><ChartNoAxesCombined size={23}/></div>
    <div className="sr-link-actions"><button className="hf-btn" aria-expanded={open} aria-controls="hedge-fund-signal-room" onClick={() => { setOpened(true); setOpen(v => !v) }}>{open ? 'Hide chart intelligence' : 'Open chart intelligence'}<ArrowRight size={15}/></button>
      <label>Saved chart evidence<select value={selected} onChange={e => { setSelected(e.target.value); setNotice('') }}><option value="">Choose a saved decision</option>{receipts.map(r => <option key={r.id} value={r.id}>{r.snapshot.source.toUpperCase()} · {r.title} · {new Date(r.createdAt).toLocaleString()}</option>)}</select></label></div>
    {attached && <div className="sr-attached-evidence"><strong>{attached.snapshot.source.toUpperCase()} · {attached.snapshot.symbol}</strong><p>Captured {new Date(attached.snapshot.capturedAt).toLocaleString()} · last bar {new Date(attached.snapshot.bars.at(-1)!.time * 1000).toLocaleString()} · {attached.snapshot.bars.length} bars</p><p>{attached.notes || 'No observation recorded.'}</p><div className="sr-link-actions">
      <button className="hf-btn" onClick={() => { setInitialEvidence(attached); setOpened(true); setOpen(true) }}>Inspect saved scenario</button>
      <button className="hf-btn" disabled={!ticker} onClick={() => { if (ticker) { onUseTicker(ticker); setNotice(`${ticker} copied to the mandate. Review the date, data source and provider setup before running research.`) } }}>Use ticker in mandate</button>
      <button className="hf-btn" onClick={() => download('tradex-chart-research-brief.md', brief(attached.snapshot, attached.scenario, attached.notes))}><Download size={14}/> Export chart brief</button>
    </div><p className="sr-link-fine">{ticker ? 'Only the ticker is copied. Chart evidence is not sent to AI providers or substituted for fundamental research.' : 'Demo, imported, futures and crypto evidence stays review-only. The equity mandate requires a supported desktop equity symbol.'}</p></div>}
    {notice && <p role="status">{notice}</p>}
    <div id="hedge-fund-signal-room" hidden={!open}>{opened && <SignalRoom workspaceContext={workspaceContext} initialEvidence={initialEvidence} onSaveEvidence={r => setSelected(r.id)}/>}</div>
  </section>
}
