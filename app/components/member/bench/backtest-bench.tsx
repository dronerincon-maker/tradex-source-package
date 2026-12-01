'use client'

import * as React from 'react'
import { Check, Copy, FlaskConical } from 'lucide-react'
import { Panel } from '../panel'
import { Input } from '@/components/workspace-ui/input'
import { Label } from '@/components/workspace-ui/label'
import { Card } from '@/components/workspace-ui/hero-195-1'
import { BorderBeam } from '@/components/workspace-ui/border-beam'
import { ChartTip, useChartPalette, grid, ticks, useCanvas, type ChartPalette, type Ctx2D, type Layout, type Tip } from './use-canvas'
import { loadJson } from '@/lib/bench/load'
import { DATA_YEARS, DEFAULT_STATE, REFERENCE_FINAL, STRATEGIES, STRATEGY_KEYS, defaultParams, fmtMoney, fmtNum, fmtPct, isReference, orderLog, pyScript, runBacktest, selectBars, shortDate, type Bar, type BenchState, type Result, type StrategyKey } from '@/lib/bench/engine'

const YEARS = Array.from({ length: DATA_YEARS.to - DATA_YEARS.from + 1 }, (_, i) => DATA_YEARS.from + i)
type Tab = 'trades' | 'orders' | 'code'

function yearTicks(bars: Bar[]) { const out: { i: number; label: string }[] = []; let last = ''; bars.forEach((b, i) => { const y = b[0].slice(0, 4); if (y !== last) { out.push({ i, label: y }); last = y } }); return out }
function xAxis(ctx: Ctx2D, L: Layout, xt: { i: number; label: string }[], font: string, P: ChartPalette) {
  ctx.fillStyle = P.muted; ctx.font = `10.5px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; let lastX = -Infinity
  for (const t of xt) { const x = Math.max(L.x(t.i), L.x0 + 16); if (x - lastX < 44) continue; lastX = x; ctx.fillText(t.label, x, L.y1 + 6) }
}
/** Single-pass tokenizer: comments, strings, keywords, numbers. One regex so a match can never re-match inside an emitted tag. */
function highlight(src: string) {
  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  return src.replace(/(#[^\n]*)|('[^']*')|\b(import|class|def|if|elif|not|and|return|print)\b|\b(\d+\.?\d*)\b/g, (m, cm, st, kw, nu) => {
    const cls = cm ? 'cm' : st ? 'st' : kw ? 'kw' : nu ? 'nu' : ''
    return `<span class="${cls}">${esc(m)}</span>`
  }).replace(/(^|<\/span>)([^<]+)/g, (_, a, t) => a + esc(t))
}

export function BacktestBench() {
  const P = useChartPalette()
  const [all, setAll] = React.useState<Bar[] | null>(null)
  const [loadError, setLoadError] = React.useState('')
  const [s, setS] = React.useState<BenchState>(DEFAULT_STATE)
  const [selected, setSelected] = React.useState<number | null>(null)
  const [tab, setTab] = React.useState<Tab>('trades')
  const [copied, setCopied] = React.useState(false)
  React.useEffect(() => { let live = true; loadJson<Bar[]>('/data/orcl-2005-2014.json').then(d => { if (live) setAll(d) }).catch(e => { if (live) setLoadError(e instanceof Error ? e.message : 'load failed') }); return () => { live = false } }, [])

  const bars = React.useMemo(() => all ? selectBars(all, s.from, s.to) : [], [all, s.from, s.to])
  const run = React.useMemo<{ R: Result; ms: number } | null>(() => {
    if (!bars.length) return null
    const t0 = performance.now(); const R = runBacktest(bars, s.key, s.params, { cash: s.cash, commission: s.comm / 100, percent: s.percent, fractional: s.fractional }); return { R, ms: performance.now() - t0 }
  }, [bars, s])
  React.useEffect(() => { setSelected(null) }, [run])

  const def = STRATEGIES[s.key]
  const update = (patch: Partial<BenchState>) => setS(p => ({ ...p, ...patch }))
  const setKey = (key: StrategyKey) => setS(p => ({ ...p, key, params: defaultParams(key) }))

  // ---------- price chart ----------
  const priceL = React.useRef<(Layout & { oy?: (v: number) => number }) | null>(null)
  const [priceTip, setPriceTip] = React.useState<Tip>(null); const [priceX, setPriceX] = React.useState<number | null>(null)
  const priceRef = useCanvas((ctx, w, h, font, P) => {
    if (!run) return; const R = run.R; const osc = R.oscillator; const padR = 58, padL = 8, top = 10, gap = 38, oscH = osc ? 90 : 0
    const mainBot = h - 24 - (osc ? oscH + gap : 0)
    const closes = bars.map(b => b[4]); let lo = Math.min(...bars.map(b => b[3])), hi = Math.max(...bars.map(b => b[2]))
    if (!osc) for (const k in R.lines) for (const v of R.lines[k]) if (v != null) { if (v < lo) lo = v; if (v > hi) hi = v }
    const pad = (hi - lo) * 0.06; lo -= pad; hi += pad
    const L: Layout = { x0: padL, x1: w - padR, y0: top, y1: mainBot, x: i => padL + (i / Math.max(1, bars.length - 1)) * (w - padR - padL), y: v => top + (1 - (v - lo) / (hi - lo)) * (mainBot - top) }
    priceL.current = L
    grid(ctx, L, ticks(lo, hi, 5), v => '$' + (v >= 20 ? v.toFixed(0) : v.toFixed(v < 10 ? 2 : 1)), font, P); xAxis(ctx, L, yearTicks(bars), font, P)
    ctx.beginPath(); closes.forEach((v, i) => { const x = L.x(i), y = L.y(v); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y) }); ctx.lineTo(L.x(bars.length - 1), L.y1); ctx.lineTo(L.x(0), L.y1); ctx.closePath(); ctx.fillStyle = P.priceSoft; ctx.fill()
    ctx.beginPath(); closes.forEach((v, i) => { const x = L.x(i), y = L.y(v); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y) }); ctx.strokeStyle = P.price; ctx.lineWidth = 1.3; ctx.lineJoin = 'round'; ctx.stroke()
    const names = Object.keys(R.lines)
    if (!osc) names.forEach((n, k) => { const line = R.lines[n]; ctx.beginPath(); let started = false; line.forEach((v, i) => { if (v == null) return; const x = L.x(i), y = L.y(v); started ? ctx.lineTo(x, y) : ctx.moveTo(x, y); started = true }); ctx.strokeStyle = P.ind[k % 3]; ctx.lineWidth = 1.5; ctx.stroke() })
    if (selected != null && R.trades[selected]) { const t = R.trades[selected]; const i0 = bars.findIndex(b => b[0] === t.entryDate), i1 = bars.findIndex(b => b[0] === t.exitDate); ctx.fillStyle = P.accentSoft; ctx.fillRect(L.x(i0), L.y0, Math.max(2, L.x(i1) - L.x(i0)), L.y1 - L.y0) }
    for (const m of R.markers) { const x = L.x(m.i), y = L.y(m.price); const sz = 6; ctx.beginPath(); if (m.side === 'buy') { ctx.moveTo(x, y + 4); ctx.lineTo(x - sz, y + 4 + sz * 1.6); ctx.lineTo(x + sz, y + 4 + sz * 1.6); ctx.fillStyle = P.good } else { ctx.moveTo(x, y - 4); ctx.lineTo(x - sz, y - 4 - sz * 1.6); ctx.lineTo(x + sz, y - 4 - sz * 1.6); ctx.fillStyle = P.bad } ctx.closePath(); ctx.fill(); ctx.strokeStyle = P.plate; ctx.lineWidth = 1.2; ctx.stroke() }
    if (osc) {
      const n = names[0], line = R.lines[n]; const oT = mainBot + gap, oB = h - 24; const oy = (v: number) => oT + (1 - v / 100) * (oB - oT); priceL.current = { ...L, oy }
      ctx.strokeStyle = P.grid; ctx.fillStyle = P.muted; ctx.font = `10.5px ${font}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
      for (const t of [s.params.low, s.params.high]) { ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(L.x0, oy(t)); ctx.lineTo(L.x1, oy(t)); ctx.stroke(); ctx.setLineDash([]); ctx.fillText(String(t), L.x1 + 6, oy(t)) }
      ctx.fillStyle = P.goodSoft; ctx.fillRect(L.x0, oy(s.params.low), L.x1 - L.x0, oB - oy(s.params.low)); ctx.fillStyle = P.badSoft; ctx.fillRect(L.x0, oT, L.x1 - L.x0, oy(s.params.high) - oT)
      ctx.beginPath(); let st = false; line.forEach((v, i) => { if (v == null) return; const x = L.x(i), y = oy(v); st ? ctx.lineTo(x, y) : ctx.moveTo(x, y); st = true }); ctx.strokeStyle = P.ind[0]; ctx.lineWidth = 1.4; ctx.stroke()
      ctx.fillStyle = P.muted; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText(n, L.x1, oT - 5)
    }
  }, [run, selected, bars, s.params.low, s.params.high], run?.R.oscillator ? 420 : 340)

  // ---------- equity chart ----------
  const eqL = React.useRef<Layout | null>(null)
  const [eqTip, setEqTip] = React.useState<Tip>(null); const [eqX, setEqX] = React.useState<number | null>(null)
  const eqRef = useCanvas((ctx, w, h, font, P) => {
    if (!run) return; const R = run.R; const padR = 64, padL = 8, top = 10, bot = h - 24
    const eq = R.equity; const bh = bars.map(b => R.stats.start / bars[0][1] * b[4])
    let lo = Math.min(...eq, ...bh), hi = Math.max(...eq, ...bh); const pad = (hi - lo) * 0.06; lo -= pad; hi += pad
    const L: Layout = { x0: padL, x1: w - padR, y0: top, y1: bot, x: i => padL + (i / Math.max(1, bars.length - 1)) * (w - padR - padL), y: v => top + (1 - (v - lo) / (hi - lo)) * (bot - top) }
    eqL.current = L
    grid(ctx, L, ticks(lo, hi, 5), v => '$' + (v >= 10000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + 'k' : v.toFixed(0)), font, P); xAxis(ctx, L, yearTicks(bars), font, P)
    let peak = -Infinity; ctx.beginPath(); eq.forEach((v, i) => { if (v > peak) peak = v; const x = L.x(i), y = L.y(peak); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y) }); for (let i = eq.length - 1; i >= 0; i--) ctx.lineTo(L.x(i), L.y(eq[i])); ctx.closePath(); ctx.fillStyle = P.badSoft; ctx.fill()
    ctx.beginPath(); bh.forEach((v, i) => { const x = L.x(i), y = L.y(v); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y) }); ctx.strokeStyle = P.compare; ctx.lineWidth = 1.2; ctx.stroke()
    ctx.beginPath(); eq.forEach((v, i) => { const x = L.x(i), y = L.y(v); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y) }); ctx.strokeStyle = P.accent; ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.stroke()
    ctx.strokeStyle = P.lineStrong; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(L.x0, L.y(R.stats.start)); ctx.lineTo(L.x1, L.y(R.stats.start)); ctx.stroke(); ctx.setLineDash([])
    const ex = L.x(eq.length - 1), ey = L.y(eq[eq.length - 1]); ctx.beginPath(); ctx.arc(ex, ey, 3.5, 0, Math.PI * 2); ctx.fillStyle = P.accent; ctx.fill(); ctx.strokeStyle = P.plate; ctx.lineWidth = 2; ctx.stroke()
  }, [run, bars], 280)

  const hover = (L: Layout | null, e: React.MouseEvent<HTMLDivElement>, render: (i: number) => Tip) => {
    if (!L || !run) return null
    const r = e.currentTarget.getBoundingClientRect(); const px = e.clientX - r.left - 8, py = e.clientY - r.top
    if (px < L.x0 || px > L.x1) return null
    const i = Math.round((px - L.x0) / (L.x1 - L.x0) * (bars.length - 1)); const tip = render(i)
    return tip ? { tip: { ...tip, x: L.x(i) + 8, y: Math.max(8, py - 20), flip: L.x(i) > r.width * 0.62 }, x: L.x(i) + 8 } : null
  }
  const onPrice = (e: React.MouseEvent<HTMLDivElement>) => { const h = hover(priceL.current, e, i => { const b = bars[i]; if (!b || !run) return null; const rows: [string, string][] = [['Open', '$' + fmtNum(b[1])], ['High', '$' + fmtNum(b[2])], ['Low', '$' + fmtNum(b[3])], ['Close', '$' + fmtNum(b[4])]]; for (const n in run.R.lines) { const v = run.R.lines[n][i]; if (v != null) rows.push([n, run.R.oscillator ? v.toFixed(1) : '$' + fmtNum(v)]) } const m = run.R.markers.find(m => m.i === i); if (m) rows.push([m.side === 'buy' ? 'Buy filled' : 'Sell filled', '$' + fmtNum(m.price)]); return { x: 0, y: 0, flip: false, title: shortDate(b[0]), rows } }); setPriceTip(h?.tip ?? null); setPriceX(h?.x ?? null) }
  const onEq = (e: React.MouseEvent<HTMLDivElement>) => { const h = hover(eqL.current, e, i => { const b = bars[i]; if (!b || !run) return null; const bh = run.R.stats.start / bars[0][1] * b[4]; return { x: 0, y: 0, flip: false, title: shortDate(b[0]), rows: [['Strategy', fmtMoney(run.R.equity[i])], ['Buy and hold', fmtMoney(bh)], ['Drawdown', fmtPct(run.R.ddSeries[i])]] } }); setEqTip(h?.tip ?? null); setEqX(h?.x ?? null) }

  const script = pyScript(s)
  const copy = async () => { try { await navigator.clipboard.writeText(script); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* clipboard blocked */ } }

  if (loadError) return <div className="tx-note" role="alert">The ORCL sample feed could not be loaded ({loadError}). It ships at /data/orcl-2005-2014.json.</div>
  if (!run) return <div className="tx-bench-loading" role="status"><FlaskConical size={18} /> Loading the sample feed…</div>
  const R = run.R, st = R.stats; const bhDiff = st.ret - st.buyHoldRet
  const tiles: { k: string; v: string; s: string; lead?: boolean; cls?: string }[] = [
    { k: 'Final portfolio value', v: fmtMoney(st.final), s: `from ${fmtMoney(st.start)}`, lead: true },
    { k: 'Total return', v: fmtPct(st.ret), s: `buy and hold ${fmtPct(st.buyHoldRet)} · ${bhDiff >= 0 ? '+' : '−'}${Math.abs(bhDiff).toFixed(1)} pts`, cls: bhDiff >= 0 ? 'positive' : 'negative' },
    { k: 'CAGR', v: fmtPct(st.cagr), s: 'annualised, calendar years' },
    { k: 'Max drawdown', v: fmtPct(st.maxdd), s: 'peak to trough, mark to market' },
    { k: 'Sharpe ratio', v: st.sharpe.toFixed(2), s: 'daily returns · √252 · rf 0' },
    { k: 'Closed trades', v: String(st.trades), s: `${st.won} won · ${st.lost} lost${R.openPosition ? ' · 1 open' : ''}` },
    { k: 'Win rate', v: st.trades ? fmtPct(st.winRate, 0) : '—', s: st.trades ? `avg trade ${fmtMoney(st.avgTrade)}` : 'no closed trades' },
    { k: 'Profit factor', v: st.trades ? (isFinite(st.profitFactor) ? st.profitFactor.toFixed(2) : '∞') : '—', s: st.trades ? `avg hold ${Math.round(st.avgBars)} bars` : 'no closed trades' },
  ]
  const names = Object.keys(R.lines); const orders = orderLog(R, s); const lastClose = bars[bars.length - 1][4]

  return <div className="tx-bench">
    <aside className="tx-bench-side">
      <div className="tx-bench-lede"><span className="tx-prov sample"><i />Sample data · not a TradeX system</span><p>Run a strategy through the backtrader engine model and read the analyzers. Same fills, same maths as the Python library.</p></div>
      <section><span className="tx-eyebrow">Data feed</span>
        <div className="tx-bench-field"><Label>Symbol <b>ORCL · daily bars</b></Label></div>
        <div className="tx-bench-row2">
          <div className="tx-bench-field"><Label htmlFor="bt-from">From</Label><select id="bt-from" value={s.from} onChange={e => { const v = +e.target.value; update({ from: v, to: Math.max(v, s.to) }) }}>{YEARS.map(y => <option key={y} value={y}>{y}</option>)}</select></div>
          <div className="tx-bench-field"><Label htmlFor="bt-to">To</Label><select id="bt-to" value={s.to} onChange={e => { const v = +e.target.value; update({ to: v, from: Math.min(v, s.from) }) }}>{YEARS.map(y => <option key={y} value={y}>{y}</option>)}</select></div>
        </div></section>
      <section><span className="tx-eyebrow">Strategy</span>
        <div className="tx-bench-seg">{STRATEGY_KEYS.map(k => <button key={k} type="button" aria-pressed={s.key === k} onClick={() => setKey(k)}>{STRATEGIES[k].name}<small>{k === 'rsi' ? 'oscillator' : 'overlay'}</small></button>)}</div>
        <p className="tx-bench-desc">{def.desc}</p>
        {def.params.map(p => <div className="tx-bench-field" key={p.k}><Label htmlFor={'bt-p-' + p.k}>{p.l} <b className="mono">{s.params[p.k]}</b></Label><input id={'bt-p-' + p.k} type="range" min={p.min} max={p.max} step={p.step} value={s.params[p.k]} onChange={e => update({ params: { ...s.params, [p.k]: +e.target.value } })} /></div>)}
      </section>
      <section><span className="tx-eyebrow">Broker</span>
        <div className="tx-bench-row2">
          <div className="tx-bench-field"><Label htmlFor="bt-cash">Cash</Label><Input id="bt-cash" className="mono" type="number" min={100} step={100} value={s.cash} onChange={e => { const v = +e.target.value; if (v >= 100) update({ cash: v }) }} /></div>
          <div className="tx-bench-field"><Label htmlFor="bt-comm">Commission %</Label><Input id="bt-comm" className="mono" type="number" min={0} max={5} step={0.05} value={s.comm} onChange={e => { const v = +e.target.value; if (v >= 0) update({ comm: v }) }} /></div>
        </div>
        <div className="tx-bench-field"><Label htmlFor="bt-pct">Sizer <b className="mono">{s.percent}% of cash</b></Label><input id="bt-pct" type="range" min={10} max={100} step={5} value={s.percent} onChange={e => update({ percent: +e.target.value })} /></div>
        <Label className="tx-bench-toggle"><input type="checkbox" checked={s.fractional} onChange={e => update({ fractional: e.target.checked })} /> Fractional shares (PercentSizer default)</Label>
      </section>
      <p className="tx-bench-foot">Fills happen at the next bar’s open, the way backtrader’s default broker executes a market order placed in <span className="mono">next()</span>. Sample data ships with the library.</p>
    </aside>

    <div className="tx-bench-main">
      <div className="tx-bench-topline"><h2>{def.name} <span>on ORCL, {s.from === s.to ? s.from : `${s.from}–${s.to}`}</span></h2><div className="tx-bench-runline"><span className="mono">{bars.length.toLocaleString()} bars · {R.trades.length} closed trades · {run.ms.toFixed(1)} ms</span>{isReference(s) && <span className="tx-status"><i />Matches backtrader 1.9.78.123 · {fmtMoney(REFERENCE_FINAL)}</span>}</div></div>
      <div className="tx-bench-tiles">{tiles.map(t => <Card className={`tx-tile ${t.lead ? 'lead' : ''}`} key={t.k}>{t.lead && <BorderBeam colorFrom="#3159b8" colorTo="#9061c5" />}<span className="k">{t.k}</span><span className="v">{t.v}</span><span className={`s ${t.cls ?? ''}`}>{t.s}</span></Card>)}</div>

      <Panel title="Price and signals" action={<div className="tx-legend"><span><i style={{ background: P.price }} />Close</span>{!R.oscillator && names.map((n, k) => <span key={n}><i style={{ background: P.ind[k % 3] }} />{n}</span>)}{R.oscillator && <span><i style={{ background: P.ind[0] }} />{names[0]} (subplot)</span>}<span><i className="tri-up" />Buy fill</span><span><i className="tri-dn" />Sell fill</span></div>}>
        <div className="tx-chartwrap" onMouseMove={onPrice} onMouseLeave={() => { setPriceTip(null); setPriceX(null) }}><canvas ref={priceRef} height={R.oscillator ? 420 : 340} /><ChartTip tip={priceTip} cursorX={priceX} /></div>
      </Panel>
      <Panel title="Portfolio value and drawdown" action={<div className="tx-legend"><span><i style={{ background: P.accent }} />Strategy</span><span><i style={{ background: P.compare }} />Buy and hold</span><span><i className="area" />Drawdown from peak</span></div>}>
        <div className="tx-chartwrap" onMouseMove={onEq} onMouseLeave={() => { setEqTip(null); setEqX(null) }}><canvas ref={eqRef} height={280} /><ChartTip tip={eqTip} cursorX={eqX} /></div>
      </Panel>

      <Panel title="Run detail" action={<div className="tx-tabs" role="tablist">{([['trades', 'Trades'], ['orders', 'Order log'], ['code', 'Python script']] as [Tab, string][]).map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className="tx-tab" onClick={() => setTab(k)}>{l}</button>)}</div>}>
        {tab === 'trades' && (R.trades.length ? <div className="tx-bench-table"><table><thead><tr><th className="l">#</th><th className="l">Entry</th><th className="l">Exit</th><th>Bars</th><th>Size</th><th>Entry px</th><th>Exit px</th><th>Net P&L</th><th>Return</th></tr></thead><tbody>
          {R.trades.map((t, k) => <tr key={k} className={selected === k ? 'sel' : ''} onClick={() => setSelected(selected === k ? null : k)}><td className="l mono">{k + 1}</td><td className="l">{shortDate(t.entryDate)}</td><td className="l">{shortDate(t.exitDate)}</td><td className="mono">{t.bars}</td><td className="mono">{s.fractional ? fmtNum(t.size, 3) : t.size}</td><td className="mono">${fmtNum(t.entryPrice)}</td><td className="mono">${fmtNum(t.exitPrice)}</td><td className={`mono ${t.pnl > 0 ? 'positive' : t.pnl < 0 ? 'negative' : ''}`}>{fmtMoney(t.pnl)}</td><td className="mono">{fmtPct(t.ret * 100, 2)}</td></tr>)}
          {R.openPosition && <tr><td className="l mono">—</td><td className="l">{shortDate(R.openPosition.date)}</td><td className="l dim">still open</td><td className="mono">{bars.length - 1 - R.openPosition.i}</td><td className="mono">{s.fractional ? fmtNum(R.openPosition.size, 3) : R.openPosition.size}</td><td className="mono">${fmtNum(R.openPosition.price)}</td><td className="mono dim">mark ${fmtNum(lastClose)}</td><td className="mono">{fmtMoney((lastClose - R.openPosition.price) * R.openPosition.size)}</td><td className="mono dim">unrealised</td></tr>}
        </tbody></table></div> : <div className="tx-empty">No closed trades in this range. Loosen the parameters or widen the date range.</div>)}
        {tab === 'orders' && (orders.length || R.rejected.length ? <div className="tx-bench-table"><table><thead><tr><th className="l">Filled</th><th className="l">Order</th><th>Size</th><th>Price</th><th>Commission</th><th>Cash after</th></tr></thead><tbody>
          {orders.map((o, k) => <tr key={k}><td className="l">{shortDate(bars[o.i][0])}</td><td className={`l ${o.side === 'buy' ? 'positive' : 'negative'}`}>{o.side === 'buy' ? 'Buy · market' : 'Sell · close'}</td><td className="mono">{s.fractional ? fmtNum(o.size, 3) : o.size}</td><td className="mono">${fmtNum(o.price)}</td><td className="mono">{fmtMoney(o.fee)}</td><td className="mono">{fmtMoney(o.cash)}</td></tr>)}
          {R.rejected.map((r, k) => <tr key={'r' + k}><td className="l">{shortDate(r.date)}</td><td className="l negative">Buy rejected</td><td colSpan={4} className="l dim">{r.reason} at the open</td></tr>)}
        </tbody></table></div> : <div className="tx-empty">No orders were placed.</div>)}
        {tab === 'code' && <>
          <div className="tx-codebar"><span>The same run, as a backtrader script. Paste it into the repo root and run it with the venv.</span><button type="button" className="tx-button" onClick={copy}>{copied ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy script</>}</button></div>
          <pre className="tx-code mono" dangerouslySetInnerHTML={{ __html: highlight(script) }} />
          <p className="tx-bench-note">{s.key === 'smacross' ? 'Reference check: with the default settings this script prints a final value of 11,101.25, max drawdown 38.87% and Sharpe 0.148 on backtrader 1.9.78.123, the same numbers this page shows. Sharpe here uses population standard deviation to match the analyzer.' : 'Indicator maths mirrors the backtrader implementations (Wilder smoothing for RSI, population standard deviation for the bands). Expect the script to agree with this page on fills and value.'}</p>
        </>}
      </Panel>
    </div>
  </div>
}
