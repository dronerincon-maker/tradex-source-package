'use client'
import * as React from 'react'
import { ArrowRight, ArrowUpRight, Check, ChevronRight, CircleHelp, Download, ExternalLink, Fingerprint, Layers3, Play, RefreshCw, SlidersHorizontal, Square, Telescope } from 'lucide-react'
import { ANALYSTS, type EngineStatus, type RunInput, type ResearchResult } from '@/lib/hedge-fund/contracts'
import { SAMPLE_RESEARCH } from '@/lib/hedge-fund/sample'
import WovenSphere from '@/components/workspace-ui/woven-sphere'
import { useWorkspaceTheme } from '../workspace-theme'
import { ResearchChart, usd, pct } from './research-chart'
import { SetupGuide } from './setup-guide'
import { HedgeFundCharts } from '../signal-room/evidence-link'
import type { WorkspaceRiskContext } from '@/lib/signal-room/context'

const initial: RunInput = { tickers: 'AAPL, MSFT', date: new Date(Date.now() - 86400000).toISOString().slice(0, 10), start: new Date(Date.now() - 15 * 86400000).toISOString().slice(0, 10), mode: 'cycle', model: '', analysts: ['graham', 'buffett', 'munger', 'pead'], capital: 50000, position: 10, exposure: 50 }
const tabs = ['Performance', 'Analyst views', 'Risk review'] as const
type View = typeof tabs[number]

export function ResearchDesk({ workspaceContext }: { workspaceContext?: WorkspaceRiskContext } = {}) {
  const { theme } = useWorkspaceTheme()
  const [status] = React.useState<EngineStatus>({ available: false })
  const checking = false
  const [provider, setProvider] = React.useState('Anthropic')
  const [input, setInput] = React.useState<RunInput>(initial)
  const [guide, setGuide] = React.useState(false)
  const [mandateOpen, setMandateOpen] = React.useState(false)
  const [preview, setPreview] = React.useState(true)
  const [view, setView] = React.useState<View>('Performance')
  const [selected, setSelected] = React.useState('AAPL')
  const [analyst, setAnalyst] = React.useState('buffett')
    const submitting = false
  const [error, setError] = React.useState('')
  const [notice, setNotice] = React.useState('')
  const job = status?.job
  const running = job?.state === 'running'
  const dataSaved = !!status?.credentials?.FINANCIAL_DATASETS_API_KEY
  const aiSaved = !!status?.credentials?.[provider === 'Anthropic' ? 'ANTHROPIC_API_KEY' : 'OPENAI_API_KEY']
  const needsAI = input.analysts.some(a => a !== 'pead')
  const ready = !!status?.available && status.version === '2.2.0' && dataSaved && (!needsAI || aiSaved)
  const models = status?.models?.filter(m => m.provider === provider) ?? []
    const result = preview ? SAMPLE_RESEARCH : job?.state === 'complete' ? job.result : undefined
  const update = <K extends keyof RunInput>(key: K, value: RunInput[K]) => setInput(v => ({ ...v, [key]: value }))
  // Hosted research is an interface preview. Credentials and execution remain in the local workspace.
  const refresh = () => setGuide(true)
  const run = () => setGuide(true)
  const cancel = () => setGuide(true)
  function download() {
    if (!result) return
    const url = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a'); a.href = url; a.download = `tradexlabs-${result.sample ? 'fictional-preview' : 'research'}-${result.asOf}.json`; a.click(); URL.revokeObjectURL(url)
    setNotice('Fictional example exported. This is an interface preview, not an engine receipt.')
  }
  const ticker = result?.universe.includes(selected) ? selected : result?.universe[0] ?? 'AAPL'
  const signals = result?.signals.filter(s => s.ticker === ticker) ?? []
  const active = signals.find(s => s.model_name === analyst) ?? signals[0]
  const activeInfo = ANALYSTS.find(a => a.id === active?.model_name)
  const totalReturn = result ? result.nav / result.capital - 1 : 0
  const drawdown = (r: ResearchResult) => { let peak = r.capital, worst = 0; for (const value of r.curve) { peak = Math.max(peak, value); worst = Math.min(worst, value / peak - 1) } return worst }

  return <div className="hf-desk">
    <div className="hf-intro">
      <div className="hf-intro-copy"><span className="hf-kicker"><Fingerprint size={14}/> AI HEDGE FUND · TRADEX RESEARCH</span><h2>Give every thesis<br/>a second opinion.</h2><p>Assemble your research desk. Compare the reasoning.<br className="hf-desktop-break"/> Keep the final decision grounded in evidence.</p><p className="hf-product-boundary">AI Hedge Fund is the multi-analyst research desk. Build custom strategies separately in QuantX Studios.</p><button className="hf-text-link" onClick={() => { setView('Analyst views'); document.getElementById('hf-results')?.scrollIntoView({ block: 'start', behavior: 'instant' }) }}>Explore the analyst views <ArrowRight size={15}/></button></div>
      <div className="hf-intro-art"><WovenSphere ariaLabel="Multi-model research woven sphere" density={4} dotSize={54} scale={83} speed={18} background="transparent" baseColor={theme === 'dark' ? '#A9C4FF' : '#3159b8'} accentColor={theme === 'dark' ? '#c2b2ec' : '#7989b6'} accentMix={16}/><span className="hf-art-caption">MULTI-MODEL RESEARCH</span></div>
      <div className="hf-intro-side"><div className="hf-engine"><i className={status?.available ? 'connected' : ''}/>{checking ? 'Checking local engine' : status?.available ? `Engine ${status.version} · on this Mac` : 'Hosted interface preview'}</div><span>Research & simulation</span><p>No brokerage connection.<br/>Every order stays simulated.</p><a href="https://github.com/virattt/ai-hedge-fund" target="_blank" rel="noreferrer">Built on AI Hedge Fund <ExternalLink size={12}/></a></div>
    </div>

    <section className="hf-setup-bar" aria-label="Research availability"><div className="hf-setup-count"><Telescope size={26}/></div><div><strong>Your research desk, ready to explore.</strong><p>Explore the interface here. Connect providers and run studies in your local workspace.</p></div><div className="hf-setup-stages"><span>Cloud execution not connected</span></div><button className="hf-btn" onClick={() => setGuide(true)}>Set up local research<ArrowRight size={15}/></button></section>

    <HedgeFundCharts workspaceContext={workspaceContext} onUseTicker={ticker=>{update('tickers',ticker);setMandateOpen(true);setNotice(`${ticker} added from chart evidence. Existing analyst results are unchanged.`)}}/>

    <div className="hf-workbench">
      <aside className={`hf-mandate ${mandateOpen ? 'is-open' : ''}`}><div className="hf-panel-heading"><div><span className="hf-kicker">RESEARCH CONFIGURATION</span><h3>Your mandate</h3></div><SlidersHorizontal size={18}/><button className="hf-mandate-edit hf-text-link" aria-expanded={mandateOpen} aria-controls="hf-mandate-fields" onClick={() => setMandateOpen(v => !v)}>{mandateOpen ? 'Close' : 'Edit'}<SlidersHorizontal size={14}/></button></div><div className="hf-mandate-summary">{input.tickers} <span>{input.mode === 'cycle' ? 'Snapshot' : 'Backtest'} · {input.analysts.length} models</span></div>
        <fieldset id="hf-mandate-fields" disabled={running || submitting} className="hf-mandate-fields">
          <label className="hf-field">Watchlist<input value={input.tickers} onChange={e => update('tickers', e.target.value)} aria-describedby="hf-watchlist-help" maxLength={60}/><small id="hf-watchlist-help">Up to 5 US equities, separated by commas.</small></label>
          <div className="hf-field"><span>Research mode</span><div className="hf-segment"><button type="button" aria-pressed={input.mode === 'cycle'} onClick={() => update('mode', 'cycle')}>Snapshot</button><button type="button" aria-pressed={input.mode === 'backtest'} onClick={() => update('mode', 'backtest')}>Backtest</button></div></div>
          <div className="hf-date-fields">{input.mode === 'backtest' && <label className="hf-field">Start date<input type="date" value={input.start} onChange={e => update('start', e.target.value)}/></label>}<label className="hf-field">{input.mode === 'cycle' ? 'As-of date' : 'End date'}<input type="date" value={input.date} max={new Date().toISOString().slice(0, 10)} onChange={e => update('date', e.target.value)}/></label></div>
          {input.mode === 'backtest' && <p className="hf-hint">Weekly rebalancing · maximum 31 days for this local setup.</p>}
          <div className="hf-analyst-select"><div className="hf-label-row"><span>Research models</span><small>{input.analysts.length} selected</small></div>{ANALYSTS.map(a => <label key={a.id} title={a.description}><input type="checkbox" checked={input.analysts.includes(a.id)} onChange={() => update('analysts', input.analysts.includes(a.id) ? input.analysts.filter(x => x !== a.id) : [...input.analysts, a.id])}/><span className="hf-monogram">{a.initials}</span><span><strong>{a.name}</strong><small>{a.specialty}</small></span><em>{a.kind}</em></label>)}</div>
          <div className="hf-provider-fields"><label className="hf-field">AI provider<select value={provider} onChange={e => setProvider(e.target.value)}><option>Anthropic</option><option>OpenAI</option></select></label><label className="hf-field">Model<select value={input.model} onChange={e => update('model', e.target.value)} disabled={!models.length}>{!models.length && <option value="">Connect local engine</option>}{models.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label></div>
          <details className="hf-limits"><summary>Capital & exposure <SlidersHorizontal size={14}/></summary><label className="hf-field">Simulated capital ($)<input type="number" min="1000" max="1000000" value={input.capital} onChange={e => update('capital', +e.target.value)}/></label><label className="hf-field">Maximum position (%)<input type="number" min="1" max="25" value={input.position} onChange={e => update('position', +e.target.value)}/></label><label className="hf-field">Maximum gross exposure (%)<input type="number" min="10" max="100" value={input.exposure} onChange={e => update('exposure', +e.target.value)}/></label><p className="hf-hint">Exposure caps are not stop-loss or prop-firm drawdown rules.</p></details>
        </fieldset>
        <div className="hf-run-area"><p>Configuration preview. Research runs and provider billing happen only in your local workspace.</p>{running ? <button className="hf-btn hf-cancel" onClick={cancel}><Square size={13}/>Cancel research</button> : <button className="hf-btn primary hf-run" disabled={submitting || checking} onClick={run}>{submitting ? <RefreshCw size={15} className="hf-spin"/> : ready ? <Play size={14}/> : <ArrowRight size={15}/>} {submitting ? 'Starting research…' : ready ? 'Run research' : 'Continue in local workspace'}</button>}<p>{running ? 'Provider requests already sent may still be billed.' : 'Simulated execution only. No trades are placed.'}</p></div>
      </aside>

      <section id="hf-results" className="hf-results" aria-label="Research results">
        <div className="hf-results-toolbar"><div className="hf-segment hf-source-switch"><button aria-pressed={preview} onClick={() => { setPreview(true); setSelected('AAPL') }}>Interface preview</button><button aria-pressed={!preview} onClick={() => setPreview(false)}>Your research{job?.state === 'complete' && <i/>}</button></div><button className="hf-icon" title="Local research setup" aria-label="Local research setup" disabled={checking} onClick={refresh}><RefreshCw size={16} className={checking ? 'hf-spin' : ''}/></button></div>
        {preview && <div className="hf-preview-note"><span>FICTIONAL EXAMPLE</span><p>Explore how a completed study reads. These values are not market data or engine results.</p></div>}
        {error && <div className="hf-error" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss error">×</button></div>}
        {notice && <p className="hf-notice" role="status">{notice}</p>}
        {!preview && running ? <div className="hf-pending" role="status"><div className="hf-pending-orbit"><RefreshCw size={27} className="hf-spin"/></div><span className="hf-kicker">RESEARCH IN PROGRESS</span><h3>Your desk is reviewing the evidence.</h3><p>Fetching market data, building model views, and applying your exposure limits. This can take several minutes.</p><div className="hf-pending-steps"><span>Market data</span><ChevronRight size={13}/><span>Analyst views</span><ChevronRight size={13}/><span>Risk review</span></div><small>Elapsed time is not a measure of progress. The desk has a 10-minute run limit.</small></div> : result ? <>
          <div className="hf-result-heading"><div><span className="hf-kicker">{result.mode === 'cycle' ? 'RESEARCH SNAPSHOT' : 'PORTFOLIO STUDY'} · {result.universe.join(' / ')}</span><h3>{result.sample ? 'Example multi-model study' : 'Your research, ready to inspect.'}</h3></div><button className="hf-icon" onClick={download} aria-label="Export research summary"><Download size={17}/></button></div>
          <div className="hf-metrics"><div><span>Portfolio value</span><strong>{usd(result.nav)}</strong><small>{result.sample ? 'Fictional portfolio' : 'Simulated portfolio'}</small></div><div><span>{result.mode === 'backtest' ? 'Period return' : 'Directional views'}</span><strong className={result.mode === 'backtest' ? totalReturn >= 0 ? 'hf-positive' : 'hf-negative' : ''}>{result.mode === 'backtest' ? pct(totalReturn) : result.signals.filter(s => !s.abstained && s.value !== 0).length}</strong><small>{result.mode === 'backtest' ? 'Before trading costs' : 'Non-zero model signals'}</small></div><div><span>{result.mode === 'backtest' ? 'Max drawdown' : 'Models abstained'}</span><strong>{result.mode === 'backtest' ? pct(drawdown(result)) : result.signals.filter(s => s.abstained).length}</strong><small>{result.mode === 'backtest' ? 'At rebalance observations' : 'Inspect before drawing conclusions'}</small></div></div>
          <div className="hf-tabs" role="tablist" aria-label="Research detail">{tabs.map((t, i) => <button key={t} id={`hf-tab-${i}`} role="tab" aria-selected={view === t} aria-controls="hf-detail" tabIndex={view === t ? 0 : -1} onClick={() => setView(t)} onKeyDown={e => { if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) { e.preventDefault(); const next = e.key === 'Home' ? 0 : e.key === 'End' ? 2 : (i + (e.key === 'ArrowRight' ? 1 : 2)) % 3; setView(tabs[next]); document.getElementById(`hf-tab-${next}`)?.focus() } }}>{t}</button>)}</div>
          <div id="hf-detail" role="tabpanel" aria-labelledby={`hf-tab-${tabs.indexOf(view)}`}>
            {view === 'Performance' && <ResearchChart key={`${result.sample}-${result.asOf}-${job?.id}`} result={result}/>}
            {view === 'Analyst views' && <div className="hf-views"><div className="hf-view-heading"><div><h4>Agreement is useful. Disagreement is evidence.</h4><p>Conviction is a model’s directional view, not a probability of profit.</p></div><label className="hf-field"><span className="sr-only">Inspect symbol</span><select aria-label="Inspect symbol" value={ticker} onChange={e => setSelected(e.target.value)}>{result.universe.map(t => <option key={t}>{t}</option>)}</select></label></div><div className="hf-signal-list">{signals.map(s => { const a = ANALYSTS.find(a => a.id === s.model_name); return <button key={s.model_name} className={active?.model_name === s.model_name ? 'selected' : ''} onClick={() => setAnalyst(s.model_name)} aria-pressed={active?.model_name === s.model_name}><span className="hf-monogram">{a?.initials ?? s.model_name.slice(0, 2)}</span><span className="hf-signal-name"><strong>{a?.name ?? s.model_name}</strong><small>{s.abstained ? 'Abstained' : s.value > 0 ? 'Bullish' : s.value < 0 ? 'Bearish' : 'Neutral'}</small></span><span className="hf-conviction"><i style={{ width: `${Math.abs(s.value) * 100}%` }} className={s.value < 0 ? 'negative' : ''}/></span><b className={s.value > 0 ? 'hf-positive' : s.value < 0 ? 'hf-negative' : ''}>{s.value > 0 ? '+' : ''}{s.value.toFixed(2)}</b><ChevronRight size={14}/></button> })}</div>{active ? <article className="hf-thesis"><span className="hf-kicker">{result.sample ? 'EXAMPLE THESIS' : 'MODEL REASONING'} · {activeInfo?.name ?? active.model_name}</span><p>{active.reasoning || 'This model did not provide a written thesis.'}</p><span>{activeInfo?.kind === 'QUANT' ? 'Quantitative model' : 'AI interpretation of an investing style'} · {result.asOf}</span></article> : <p className="hf-hint">No model views were returned for this symbol. Inspect skipped symbols and data coverage.</p>}</div>}
            {view === 'Risk review' && <div className="hf-risk-review"><div className="hf-risk-head"><Fingerprint size={25}/><div><h4>Conviction requests. Risk decides.</h4><p>Final exposure after the mandate’s deterministic limits.</p></div><span>{result.clamps} clamps</span></div>{Object.entries(result.weights).map(([ticker, weight]) => <div className="hf-weight" key={ticker}><strong>{ticker}</strong><div><i style={{ width: `${Math.min(100, Math.abs(weight) * 100)}%` }}/></div><span>{pct(weight)} NAV</span></div>)}{!Object.keys(result.weights).length && <p>No positions were proposed. Review neutral, abstained, and skipped views.</p>}<div className="hf-risk-disclosure"><strong>What these limits do not cover</strong><p>Daily loss limits, trailing drawdown, futures sizing, commissions, slippage, and margin are not modelled. This equity study does not validate prop-firm eligibility.</p></div></div>}
          </div>
          {result.skipped.length > 0 && <div className="hf-error">Skipped symbols: {result.skipped.map(s => s.ticker).join(', ')}. Data was unavailable; these are not neutral analyst views.</div>}
          <div className="hf-receipt"><Fingerprint size={17}/><div><strong>{result.sample ? 'Example study · not a research receipt' : `Engine ${result.version} · ${result.model}`}</strong><span>{result.mode === 'cycle' ? `As of ${result.asOf}` : `${result.dates[0]} — ${result.asOf}`} · {result.universe.length} symbols · {result.sample ? 'Fictional data' : 'Simulated execution'}</span></div><button className="hf-text-link" onClick={download}>Export <ArrowUpRight size={14}/></button></div>
        </> : <div className="hf-empty"><Telescope size={37} strokeWidth={1.3}/><span className="hf-kicker">{job?.state === 'failed' ? 'RESEARCH NEEDS ATTENTION' : job?.state === 'cancelled' ? 'RUN CANCELLED' : 'YOUR FIRST STUDY STARTS HERE'}</span><h3>{job?.state === 'failed' ? 'The run could not complete.' : 'Evidence before conviction.'}</h3><p>{job?.error ?? (job?.state === 'cancelled' ? 'Change your settings when you are ready to try again.' : 'Run your first study in the local workspace. Its results stay on your computer and do not sync to this hosted preview.')}</p><button className="hf-btn" onClick={() => { if (!ready) setGuide(true); else { setMandateOpen(true); requestAnimationFrame(() => document.getElementById('hf-mandate-fields')?.querySelector('input')?.focus()) } }}>{ready ? 'Review mandate' : 'Open setup guide'}<ArrowRight size={15}/></button><button className="hf-text-link" onClick={() => setPreview(true)}>Explore a fictional example</button></div>}
        <div className="hf-desk-foot"><Layers3 size={17}/><p>Investor-inspired models, transparent reasoning, deterministic exposure limits. <strong>Your operating system still makes the final call.</strong></p></div>
      </section>
    </div>
    <div className="hf-bottom-note"><CircleHelp size={15}/><span>Equity research sandbox · No live performance claim · Historical AI analysis may contain look-ahead bias.</span><button onClick={() => setGuide(true)}>Setup help <ArrowUpRight size={13}/></button></div>
    <SetupGuide open={guide} onClose={() => setGuide(false)}/>
  </div>
}
