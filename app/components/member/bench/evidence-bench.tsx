'use client'

import * as React from 'react'
import { FileSearch, SlidersHorizontal, Copy } from 'lucide-react'
import { Panel } from '../panel'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/workspace-ui/tabs'
import { Card } from '@/components/workspace-ui/hero-195-1'
import { Button } from '@/components/workspace-ui/button'
import { ChartTip, grid, ticks, useCanvas, type Layout, type Tip } from './use-canvas'
import { LinkedPerformance } from './linked-performance'
import { useEvidenceView } from './use-evidence-view'
import { writeEvidenceView } from '@/lib/bench/evidence-view'
import { loadJson } from '@/lib/bench/load'
import { DISCLOSURE, MC, PLAT, SUITE, SYS, SYS_KEYS, bySide, costLabel, costNote, dt, fdate, fmtCell, ftime, limitations, money, money0, num, runKey, stats, suiteStrip, sumVal, tradesFor, type Cost, type EvidenceData, type NTrade, type PlatKey, type Side, type SysKey } from '@/lib/bench/evidence'

type Tab = 'analyzer' | 'trades' | 'verify' | 'source' | 'related'
type BarHit = { x: number; w: number; label: string; rows: [string, string][] }

export function EvidenceBench() {
  const [data, setData] = React.useState<EvidenceData | null>(null)
  const [loadError, setLoadError] = React.useState('')
  const { sys, plat, cost, side, tab, compare, update } = useEvidenceView()
  const setPlat = (plat: PlatKey) => update({ plat })
  const setCost = (cost: Cost) => update({ cost })
  const setSide = (side: Side) => update({ side })
  const setTab = (tab: Tab) => update({ tab })
  const [filtersOpen, setFiltersOpen] = React.useState(false)
  const [copyStatus, setCopyStatus] = React.useState('')
  const copyView = async () => {
    const url = writeEvidenceView(new URL(location.href), { sys, plat, cost, side, tab, compare })
    try { await navigator.clipboard.writeText(url.href); setCopyStatus('View link copied') }
    catch { setCopyStatus('Copy the current address from your browser') }
  }
  const [trShown, setTrShown] = React.useState(100)
  const [trExit, setTrExit] = React.useState('all')
  React.useEffect(() => { let live = true; loadJson<EvidenceData>('/data/evidence-runs.json').then(d => { if (live) setData(d) }).catch(e => { if (live) setLoadError(e instanceof Error ? e.message : 'load failed') }); return () => { live = false } }, [])
  React.useEffect(() => { setTrShown(100); setTrExit('all') }, [sys, plat, cost, side])

  const pickSys = (k: SysKey) => update({ sys: k, plat: SYS[k].ts ? plat : 'nt' })
  const r = data?.runs[runKey(plat, sys)]
  const cur = React.useMemo(() => {
    if (!r) return null
    const all = tradesFor(r, plat, cost), other = tradesFor(r, plat, cost === 'comm' ? 'nocomm' : 'comm')
    const ts = bySide(all, side), to = bySide(other, side)
    return { all, ts, S: stats(ts), O: stats(to), netTrades: cost === 'comm' ? ts : to, grossTrades: cost === 'comm' ? to : ts }
  }, [r, plat, cost, side])
  const suite = React.useMemo(() => data ? suiteStrip(data) : null, [data])

  // ---------- years + histogram ----------
  const yrHits = React.useRef<BarHit[]>([]); const [yrTip, setYrTip] = React.useState<Tip>(null); const [yrNote, setYrNote] = React.useState('')
  const yrRef = useCanvas((ctx, w, h, font, P) => {
    if (!cur) return; const by: Record<number, number> = {}, cnt: Record<number, number> = {}
    for (const t of cur.ts) { const y = dt(t.xt).getUTCFullYear(); by[y] = (by[y] || 0) + t.net; cnt[y] = (cnt[y] || 0) + 1 }
    const years = Object.keys(by).map(Number).sort(); const vals = years.map(y => by[y]); if (!years.length) return
    const padR = 62, padL = 8, top = 14, bot = h - 24; let lo = Math.min(0, ...vals), hi = Math.max(0, ...vals); const pad = (hi - lo) * .12; lo -= pad; hi += pad
    const L: Layout = { x0: padL, x1: w - padR, y0: top, y1: bot, x: i => i, y: v => top + (1 - (v - lo) / (hi - lo)) * (bot - top) }; const bw = (L.x1 - L.x0) / years.length
    grid(ctx, L, ticks(lo, hi, 4), v => (v < 0 ? '−' : '') + '$' + Math.abs(v / 1000).toFixed(0) + 'k', font, P)
    ctx.strokeStyle = P.line; ctx.beginPath(); ctx.moveTo(L.x0, L.y(0)); ctx.lineTo(L.x1, L.y(0)); ctx.stroke()
    const hits: BarHit[] = []
    years.forEach((y, i) => { const x = L.x0 + i * bw + bw * .22, wd = bw * .56, ya = L.y(0), yb = L.y(vals[i]); ctx.fillStyle = vals[i] >= 0 ? P.accent : P.bad; ctx.fillRect(x, Math.min(ya, yb), wd, Math.abs(yb - ya) || 1)
      ctx.fillStyle = P.muted; ctx.font = `10.5px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(String(y), x + wd / 2, L.y1 + 7)
      ctx.fillStyle = P.slate; ctx.textBaseline = vals[i] >= 0 ? 'bottom' : 'top'; ctx.fillText((vals[i] < 0 ? '−' : '') + '$' + Math.abs(vals[i] / 1000).toFixed(1) + 'k', x + wd / 2, vals[i] >= 0 ? yb - 3 : yb + 3)
      hits.push({ x, w: wd, label: String(y), rows: [['Net', money(vals[i])], ['Trades', String(cnt[y])]] }) })
    yrHits.current = hits; setYrNote(`by exit date · ${years[0]} and ${years[years.length - 1]} are partial years`)
  }, [cur], 220)
  const hsHits = React.useRef<BarHit[]>([]); const [hsTip, setHsTip] = React.useState<Tip>(null); const [hsNote, setHsNote] = React.useState('')
  const hsRef = useCanvas((ctx, w, h, font, P) => {
    if (!cur || !cur.ts.length) return; const v = cur.ts.map(t => t.net); const lo = Math.min(...v), hi = Math.max(...v)
    const raw = (hi - lo) / 28 || 1, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p, step = (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p; const b0 = Math.floor(lo / step) * step, nb = Math.ceil((hi - b0) / step) + 1; const bins = new Array(nb).fill(0); for (const x of v) bins[Math.min(nb - 1, Math.floor((x - b0) / step))]++
    const padR = 48, padL = 8, top = 14, bot = h - 24; const mx = Math.max(...bins); const L: Layout = { x0: padL, x1: w - padR, y0: top, y1: bot, x: i => i, y: n => top + (1 - n / (mx * 1.08)) * (bot - top) }; const bw = (L.x1 - L.x0) / nb
    grid(ctx, L, ticks(0, mx, 4).filter(t => t > 0), t => String(t), font, P)
    const hits: BarHit[] = []
    bins.forEach((n: number, i: number) => { const x = L.x0 + i * bw; const from = b0 + i * step; ctx.fillStyle = from >= 0 ? P.accent : P.slate; ctx.fillRect(x + 1, L.y(n), Math.max(1, bw - 2), L.y1 - L.y(n)); hits.push({ x, w: bw, label: `${money0(from)} to ${money0(from + step)}`, rows: [['Trades', String(n)]] }) })
    const zx = L.x0 + ((0 - b0) / step) * bw; ctx.strokeStyle = P.signal; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(zx, L.y0); ctx.lineTo(zx, L.y1); ctx.stroke(); ctx.setLineDash([])
    ctx.fillStyle = P.muted; ctx.font = `10.5px ${font}`; ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.fillText(money0(b0), L.x0, L.y1 + 7); ctx.textAlign = 'center'; ctx.fillText('$0', zx, L.y1 + 7); ctx.textAlign = 'right'; ctx.fillText(money0(b0 + nb * step), L.x1, L.y1 + 7)
    hsHits.current = hits; setHsNote(`${cur.ts.length.toLocaleString()} trades · $${step.toLocaleString()} bins · count`)
  }, [cur], 220)
  const barHover = (hits: BarHit[], set: (t: Tip) => void) => (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect(); const px = e.clientX - rect.left - 10, py = e.clientY - rect.top
    const b = hits.find(b => px >= b.x && px <= b.x + b.w); set(b ? { x: px + 10, y: Math.max(6, py - 18), flip: px > rect.width * .62, title: b.label, rows: b.rows } : null)
  }

  if (loadError) return <div className="tx-note" role="alert">The evidence exports could not be loaded ({loadError}). They ship at /data/evidence-runs.json.</div>
  if (!data || !r || !cur || !suite) return <div className="tx-bench-loading" role="status"><FileSearch size={18} /> Loading the exports…</div>
  const { all, ts, S, O } = cur
  const first = all[0]?.et ?? 0, last = all[all.length - 1]?.xt ?? 0
  const method = `${r.platform} strategy backtest on ${r.instrument}, ${r.bar} bars, ${fdate(first)} to ${fdate(last)}. ${all.length.toLocaleString()} closed trades. Costs: ${costLabel(plat, cost)}. Strategy label in export: ${r.label}.`
  const sharpe = sumVal(r, cost, side, plat === 'nt' ? 'Sharpe ratio' : 'Sharpe Ratio')
  const drag = O.net - S.net; const dragPct = O.net ? drag / O.net * 100 : 0
  const tiles: { k: string; v: string; s: string; lead?: boolean; sm?: boolean }[] = [
    { k: 'Net profit', v: money0(S.net), s: `${S.n.toLocaleString()} closed trades · ${money(S.avg)} average`, lead: true },
    { k: 'Profit factor', v: S.pf ? num(S.pf) : '—', s: `won ${money0(S.gp)} · lost ${money0(S.gl)}` },
    { k: 'Max drawdown', v: money0(-S.maxdd), s: plat === 'ts' && side === 'all' ? `close to close · intraday ${money0(Number(sumVal(r, cost, side, 'Max. Drawdown (Intra-Day Peak to Valley)')) || 0)}` : 'closed-trade peak to trough' },
    { k: 'Sharpe ratio', v: sharpe != null && sharpe !== '' ? num(+sharpe) : '—', s: 'as reported by the platform' },
    { k: cost === 'comm' ? 'Cost drag' : 'Costs excluded', v: cost === 'comm' ? money0(-S.cost) : money0(S.cost), s: cost === 'comm' ? `${num(dragPct, 1)}% of gross net profit` : 'this view is gross of costs' },
    { k: 'Average win / loss', v: `${money0(S.avgW)} / ${money0(S.avgL)}`, s: S.avgL ? `ratio ${num(S.avgW / -S.avgL)}` : '—', sm: true },
    { k: 'Largest loss', v: money0(S.largestL), s: `largest win ${money0(S.largestW)}` },
    { k: 'Winning · losing · even', v: `${S.w} · ${S.l} · ${S.e}`, s: 'counts, not a rate', sm: true },
  ]
  const summary = r.summary[cost]; const nt = plat === 'nt'
  const exits = [...new Set(ts.map(t => t.xname))].sort(); const filtered = trExit === 'all' ? ts : ts.filter(t => t.xname === trExit); const shown = filtered.slice(0, trShown)
  const cumMap = new Map<NTrade, number>(); { let c = 0; ts.forEach(t => { c += t.net; cumMap.set(t, c) }) }
  const v = r.verify[cost]; const rep = (k: string) => { const x = summary[k]; return Array.isArray(x) ? x[0] : x }
  const verifyRows: [string, unknown, number, (x: number) => string][] = [['Total net profit', rep(nt ? 'Total net profit' : 'Total Net Profit'), v.net, money], ['Max drawdown, close to close', Math.abs(Number(rep(nt ? 'Max. drawdown' : 'Max. Drawdown (Trade Close to Trade Close)')) || 0), v.maxdd, money], ['Profit factor', rep(nt ? 'Profit factor' : 'Profit Factor'), v.pf, x => num(x)], ['Closed trades', rep(nt ? 'Total # of trades' : 'Total Number of Trades'), v.n, x => x.toLocaleString()], ['Winning trades', rep(nt ? '# of winning trades' : 'Winning Trades'), v.wins, x => x.toLocaleString()], ['Losing trades', rep(nt ? '# of losing trades' : 'Losing Trades'), v.losses, x => x.toLocaleString()], ['Even trades', rep(nt ? '# of even trades' : 'Even Trades'), v.even, x => x.toLocaleString()]]
  const settings = r.settings || {}; const sKeys = Object.keys(settings); let showKeys = sKeys
  if (plat === 'ts') { const on = sKeys.filter(k => k.includes('v2.4')); showKeys = sKeys.filter(k => !k.startsWith('!!!')).concat(on) }
  const e = MC.endpoints, d = MC.drawdown

  return <div className="tx-bench tx-evidence">
    <div className="tx-evidence-context"><div><span className="tx-eyebrow">EXPORTED STRATEGY RESULTS</span><strong>{SYS[sys].name} <span>· {PLAT[plat]}</span></strong><p>{side === 'all' ? 'All directions' : side + ' trades'} · {cost === 'comm' ? plat === 'nt' ? 'Net of commission' : 'With modelled slippage' : 'Without modelled costs'} · Backtested</p></div><div><Button variant="outline" size="sm" onClick={copyView}><Copy size={14}/> Copy view link</Button><span role="status">{copyStatus}</span></div></div>
    <button type="button" className="tx-filter-toggle" aria-expanded={filtersOpen} aria-controls="evidence-filters" onClick={() => setFiltersOpen(!filtersOpen)}><SlidersHorizontal size={17}/> {filtersOpen ? 'Hide filters' : 'Change system or filters'}<span>{SYS[sys].name}</span></button>
    <aside id="evidence-filters" className={`tx-bench-side ${filtersOpen ? 'is-expanded' : ''}`}>
      <div className="tx-bench-lede"><h2>Don’t take the curve on trust. <strong>Inspect the export.</strong></h2><p>Every figure here comes from a NinjaTrader 8 or TradeStation strategy export in the data folders, trade by trade, and is recomputed from that trade list before it is shown.</p></div>
      <section><span className="tx-eyebrow">System</span>
        <div className="tx-bench-seg">{SYS_KEYS.map(k => <button key={k} type="button" aria-pressed={sys === k} onClick={() => pickSys(k)}>{SYS[k].name}<small>{SYS[k].ts ? 'NT · TS' : 'NT only'}</small></button>)}</div>
        <div className="tx-bench-chips"><span className="tx-prov"><i />Backtested</span></div>
        <p className="tx-bench-statusnote">Historical strategy exports. No live account is connected to this view.</p></section>
      <section><span className="tx-eyebrow">Platform</span>
        <div className="tx-bench-seg">{(Object.keys(PLAT) as PlatKey[]).map(k => <button key={k} type="button" aria-pressed={plat === k} disabled={k === 'ts' && !SYS[sys].ts} onClick={() => setPlat(k)}>{PLAT[k]}<small>{k === 'nt' ? `MNQ · ${SYS[sys].bar}` : SYS[sys].ts ? '@MNQ · 1-min' : 'no export'}</small></button>)}</div></section>
      <section><span className="tx-eyebrow">Costs</span>
        <div className="tx-bench-pills"><button type="button" className="tx-pill" aria-pressed={cost === 'comm'} onClick={() => setCost('comm')}>With costs</button><button type="button" className="tx-pill" aria-pressed={cost === 'nocomm'} onClick={() => setCost('nocomm')}>Without costs</button></div>
        <p className="tx-bench-desc">{costNote(plat, cost)}</p></section>
      <section><span className="tx-eyebrow">Direction</span>
        <div className="tx-bench-pills">{(['all', 'long', 'short'] as Side[]).map(k => <button key={k} type="button" className="tx-pill" aria-pressed={side === k} onClick={() => setSide(k)}>{k[0].toUpperCase() + k.slice(1)}</button>)}</div></section>
      <p className="tx-bench-foot">Start with the result after modelled costs, then compare the gross result. Drawdown is measured from closed trades; intratrade losses can be larger.</p>
    </aside>

    <div className="tx-bench-main">
      <LinkedPerformance key={`${sys}-${plat}-${side}`} title={`${SYS[sys].name} · ${PLAT[plat]}`} netTrades={cur.netTrades} grossTrades={cur.grossTrades} basis={cost} platform={plat} compare={compare} onCompare={compare => update({ compare })} />
      <details className="tx-source-disclosure"><summary>Method and source limitations</summary>
      <div className="tx-claim">
        <div className="k">Label</div><div className="v"><b>Backtested result</b> · {SYS[sys].name} · {side === 'all' ? 'all trades' : side + ' trades only'} · {cost === 'comm' ? 'net of modelled costs' : 'gross of costs'}</div>
        <div className="k">Method</div><div className="v">{method}</div>
        <div className="k">Limitation</div><div className="v lim">{limitations(sys, plat, cost, side).join(' ')}</div>
      </div>
      </details>
      <div className="tx-bench-tiles">{tiles.map(t => <Card className={`tx-tile ${t.lead ? 'lead' : ''}`} key={t.k}><span className="k">{t.k}</span><span className={`v ${t.sm ? 'sm' : ''}`}>{t.v}</span><span className="s">{t.s}</span><span className="c"><span className="tx-prov"><i />Backtested</span></span></Card>)}</div>


      <div className="tx-two-col">
        <Panel title="Net profit by calendar year" description={yrNote}><div className="tx-chartwrap" onMouseMove={barHover(yrHits.current, setYrTip)} onMouseLeave={() => setYrTip(null)}><canvas ref={yrRef} height={220} /><ChartTip tip={yrTip} /></div></Panel>
        <Panel title="Distribution of trade net P&L" description={hsNote}><div className="tx-chartwrap" onMouseMove={barHover(hsHits.current, setHsTip)} onMouseLeave={() => setHsTip(null)}><canvas ref={hsRef} height={220} /><ChartTip tip={hsTip} /></div></Panel>
      </div>

      <details className="tx-source-disclosure"><summary>Five-system overview · NinjaTrader exports</summary>
      <div className="tx-suite">
        <div><span className="k">Suite · five systems · NinjaTrader · net of costs</span><span className="v">{money0(suite.net)}</span><span className="s">{suite.n.toLocaleString()} closed trades across the exports on file. This is the funnel’s verified set.</span></div>
        <div><span className="k">Suite profit factor</span><span className="v">{num(suite.gp / -suite.gl)}</span><span className="s">won {money0(suite.gp)} · lost {money0(suite.gl)} · costs {money0(suite.cost)}</span></div>
        <div><span className="k">Max drawdown, per system</span><div className="dd">{suite.dds.map(([k, x]) => <span key={k}><span>{k}</span><span>{money0(-x)}</span></span>)}</div></div>
        <div><span className="k">Not on this strip</span><span className="s">Drawdown is never summed across systems. TradeStation runs are excluded: fixed 10-contract sizing and no commission make them a different scale. Composite PDF figures are listed under Related evidence, not here.</span></div>
      </div>
      </details>

      <Tabs value={tab} onValueChange={value => setTab(value as Tab)}>
      <Panel title="Export detail" action={<TabsList className="tx-export-tabs" aria-label="Export detail">{([['analyzer', 'Platform summary'], ['trades', 'Trade list'], ['verify', 'Verification'], ['source', 'Source and settings'], ['related', 'Related evidence']] as [Tab, string][]).map(([k, l]) => <TabsTrigger key={k} value={k}>{l}</TabsTrigger>)}</TabsList>}>

        <TabsContent value="analyzer">
          <div className="tx-bench-table tall"><table><thead><tr><th className="l">Metric as exported</th><th>All trades</th><th>Long</th><th>Short</th></tr></thead><tbody>
            {Object.keys(summary).filter(k => !['All Trades', 'All trades'].includes(k)).map(k => { const val = summary[k]; if (typeof val === 'string' && /^\d{4}-\d\d-\d\d/.test(val)) return <tr key={k}><td className="l">{k}</td><td className="mono l" colSpan={3}>{val.slice(0, 16)}</td></tr>; const arr = Array.isArray(val) ? val : [val, null, null]; const flag = k.toLowerCase().includes('percent profitable'); return <tr key={k}><td className={`l ${flag ? 'dim' : ''}`}>{k}{flag && <> <span className="tx-flag">not a claim</span></>}</td>{arr.map((x, i) => <td key={i} className={`mono ${typeof x === 'number' && x < 0 ? 'negative' : ''} ${flag ? 'dim' : ''}`}>{fmtCell(k, x, plat)}</td>)}</tr> })}
          </tbody></table></div>
          <p className="tx-bench-note">{nt ? 'Rows and values are the NinjaTrader 8 strategy analyzer export, unedited. “Percent profitable” is the platform’s own row; the brand claim discipline does not allow it to be published as a rate, and the ORB profile (many small wins, fewer large losses) shows why the row is not informative on its own.' : 'Rows and values are the TradeStation Performance Summary and Trade Analysis sheets, unedited. Drawdown is reported two ways: intraday peak-to-valley and trade-close-to-trade-close. Percent figures are exported as fractions and shown here as percentages.'}</p>
        </TabsContent>
        <TabsContent value="trades">
          <div className="tx-toolbar"><span>{shown.length.toLocaleString()} of {filtered.length.toLocaleString()} trades</span><select value={trExit} onChange={e => { setTrExit(e.target.value); setTrShown(100) }} aria-label="Filter by exit reason"><option value="all">All exits</option>{exits.map(x => <option key={x} value={x}>{x}</option>)}</select>{shown.length < filtered.length && <Button type="button" variant="outline" size="sm" onClick={() => setTrShown(n => n + 100)}>Show 100 more</Button>}</div>
          <div className="tx-bench-table tall"><table><thead><tr><th className="l">#</th><th className="l">Entry</th><th className="l">Exit</th><th className="l">Side</th><th>Qty</th><th>Entry px</th><th>Exit px</th><th className="l">Exit reason</th><th>Costs</th><th>Net P&L</th><th>Cumulative</th></tr></thead><tbody>
            {shown.map((t, i) => <tr key={i}><td className="l mono dim">{ts.indexOf(t) + 1}</td><td className="l mono">{ftime(t.et)}</td><td className="l mono">{ftime(t.xt)}</td><td className="l">{t.side > 0 ? 'Long' : 'Short'}</td><td className="mono">{t.qty}</td><td className="mono">{num(t.ep)}</td><td className="mono">{num(t.xp)}</td><td className="l mono dim">{t.xname}</td><td className="mono dim">{t.cost ? money(t.cost) : '—'}</td><td className={`mono ${t.net < 0 ? 'negative' : ''}`}>{money(t.net)}</td><td className="mono">{money(cumMap.get(t) ?? 0)}</td></tr>)}
          </tbody></table></div>
        </TabsContent>
        <TabsContent value="verify">
          <div className="tx-bench-table"><table><thead><tr><th className="l">Metric · all trades</th><th>Platform report</th><th>Recomputed from trade list</th><th className="l">Check</th></tr></thead><tbody>
            {verifyRows.map(([k, a, b, f]) => { const an = a == null ? null : Number(a); const ok = an != null && Number.isFinite(an) && Math.abs(an - b) < 0.011; return <tr key={k}><td className="l">{k}</td><td className="mono">{an == null || !Number.isFinite(an) ? '—' : f(an)}</td><td className="mono">{f(b)}</td><td className="l">{ok ? <span className="tx-status"><i />match</span> : <span className="tx-flag">differs</span>}</td></tr> })}
          </tbody></table></div>
          <p className="tx-bench-note">Recomputation walks the exported trade list in order, summing net profit per trade and tracking the running peak. It reproduces the platform summary for every run in both cost settings. Intraday drawdown cannot be recomputed from a closed-trade list and is shown only as the platform reported it. The NinjaTrader gross view is derived by adding each trade’s commission back to its net profit.</p>
        </TabsContent>
        <TabsContent value="source">
          <div className="tx-kv">{([['Platform', r.platform], ['Instrument', r.instrument + (nt ? ' (export symbol MNQ 06-26 / 09-26, back-adjusted history)' : '')], ['Bars', r.bar], ['Period', fdate(first) + ' to ' + fdate(last)], ['Strategy label', r.label], ['Closed trades', all.length.toLocaleString()], ['Cost setting', costLabel(plat, cost)], ['Folder', '~/Downloads/' + r.folder]] as [string, string][]).map(([k, x]) => <React.Fragment key={k}><span className="k">{k}</span><span className="v">{x}</span></React.Fragment>)}</div>
          <div className="tx-toolbar">Files read</div><ul className="tx-files">{r.files.map(f => <li key={f}>{f}</li>)}</ul>
          <div className="tx-toolbar">Platform settings</div>
          <div className="tx-kv">{showKeys.length ? showKeys.map(k => <React.Fragment key={k}><span className="k">{k.replace('!!!_QuantPivot_v2.4 - ', 'v2.4 · ')}</span><span className="v">{String(settings[k]).replace(/"/g, '')}</span></React.Fragment>) : <><span className="k">Settings</span><span className="v">No settings export in this folder for this run. Bar size and instrument are read from the trade list.</span></>}</div>
        </TabsContent>
        <TabsContent value="related"><div className="tx-rel">
          <div><h4>Composite track record PDF</h4><p>All4Combo.pdf, one page, “Systematic Futures Portfolio – Composite Track Record”, prepared 4 Jun 2026. A different composition from this bench: QuantORB (NinjaTrader), Pivot 921, Pivot 930 and ORB 930 (TradeStation), Jun 2016 to Jun 2026.</p>
            <div className="mini"><span>As reported</span><span>$452,897 net · 7,840 trades · PF 1.40 · max DD $21,613 · Sharpe 1.65</span><span>Ledger</span><span>Not embedded in the PDF; the report says so itself</span><span>Costs</span><span>Pivot 921 at zero commission; slippage not modelled in any sleeve</span><span>Header</span><span>Still carries a “[YOUR FIRM / ENTITY]” placeholder</span></div>
            <p><span className="tx-flag">Unverified</span> Listed here because it exists, not because it can be published. It needs its complete ledger and a version, cost and parameter manifest before any figure from it leaves this tab.</p></div>
          <div><h4>Resampling experiment · QuantORB 3.1 net</h4><p>tradex-orb31-net-monte-carlo.json (7 Sep 2026). {MC.method}. Horizon {MC.config.horizon} trades, block {MC.config.block}, {MC.config.runs.toLocaleString()} runs, seed {MC.config.seed}, extra cost {MC.config.extraCost}.</p>
            <div className="mini"><span>End P&L, 100 trades</span><span>p5 {money0(e.p5)} · p50 {money0(e.p50)} · p95 {money0(e.p95)}</span><span>Max drawdown</span><span>p50 {money0(-d.p50)} · p95 {money0(-d.p95)} · worst {money0(-d.max)}</span><span>Runs ending in loss</span><span>{num(MC.lossShare, 1)}%</span></div>
            <p>{MC.limitations} Source hashes pinned in the file’s manifest.</p></div>
          <div><h4>Funnel proof pack parity</h4><p>The values in the mid-ticket funnel’s proof pack for {SUITE.map(k => SYS[k].name).join(', ')} (net profit, profit factor, max drawdown, average trade, commission) match these exports to the cent, and the suite strip above reproduces its headline set: {suite.n.toLocaleString()} trades, {money0(suite.net)} net.</p><p>The funnel deliberately does not render the platform’s percent-profitable row. This bench keeps the row in the platform summary, flagged, so the export is shown whole.</p></div>
          <div><h4>Sources that were empty or derived</h4><div className="mini"><span>Empty</span><span>{data.empty_sources.join(' · ')} (folders and their zips contain no files)</span><span>Derived</span><span>tradexlabs-midticket/public/data/backtest-observations.csv is built from these same NinjaTrader exports and adds nothing new</span><span>Duplicate</span><span>~/Downloads/Pivot.xlsx is byte-identical to the TradeStation no-cost Pivot workbook</span><span>Not evidence</span><span>Scene MP4s and the animated stats video bake figures into pixels that disagree with the exports; not used</span></div></div>
        </div></TabsContent>
      </Panel>
      </Tabs>
      <p className="tx-disclosure">{DISCLOSURE}</p>
    </div>
  </div>
}
