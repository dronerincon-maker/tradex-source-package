'use client'

import * as React from 'react'
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react'
import { Panel } from '../panel'
import { Button } from '@/components/workspace-ui/button'
import { fdate, money, money0, type Cost, type PlatKey, type NTrade, type CurvePoint } from '@/lib/bench/evidence'
import { performanceModel, pointAtOrBefore } from '@/lib/bench/performance'
import { useCanvas, useChartPalette, grid, ticks, type Layout } from './use-canvas'

type Props = { netTrades: NTrade[]; grossTrades: NTrade[]; basis: Cost; platform: PlatKey; title: string; compare: boolean; onCompare: (value: boolean) => void }

export function LinkedPerformance({ netTrades, grossTrades, basis, platform, title, compare, onCompare }: Props) {
  const model = React.useMemo(() => performanceModel(netTrades, grossTrades), [netTrades, grossTrades])
  const [selected, setSelected] = React.useState<number | null>(null)
  const palette = useChartPalette()
  const active = basis === 'comm' ? model.net : model.gross
  const other = basis === 'comm' ? model.gross : model.net
  const netLabel = platform === 'nt' ? 'Net of commission' : 'With modelled slippage'
  const grossLabel = platform === 'nt' ? 'Before commission' : 'Without slippage'
  const label = basis === 'comm' ? netLabel : grossLabel
  const otherLabel = basis === 'comm' ? grossLabel : netLabel
  const xmin = model.times[0] ?? 0, xmax = model.times.at(-1) ?? 1
  const index = Math.min(selected ?? model.times.length - 1, Math.max(0, model.times.length - 1))
  const time = model.times[index] ?? xmin
  const atNet = pointAtOrBefore(model.net.curve, time), atGross = pointAtOrBefore(model.gross.curve, time)
  const atActive = basis === 'comm' ? atNet : atGross
  const cursor = (time - xmin) / (xmax - xmin || 1)
  const start = { x: xmin, y: 0, dd: 0 }
  const dateTicks = [xmin, xmin + (xmax - xmin) / 2, xmax]
  function layout(w: number, h: number, lo: number, hi: number): Layout {
    return { x0: 8, x1: w - 70, y0: 12, y1: h - 28, x: t => 8 + (t - xmin) / (xmax - xmin || 1) * (w - 78), y: v => 12 + (hi - v) / (hi - lo || 1) * (h - 40) }
  }
  const equityRef = useCanvas((ctx, w, h, font, P) => {
    const values = [0, ...active.curve.map(p => p.y), ...(compare ? other.curve.map(p => p.y) : [])]
    let lo = Math.min(...values), hi = Math.max(...values); const pad = (hi - lo || 1) * .08; lo -= pad; hi += pad
    const L = layout(w, h, lo, hi)
    grid(ctx, L, ticks(lo, hi, 4), v => money0(v), font, P)
    const drawLine = (curve: CurvePoint[], color: string, dashed: boolean) => {
      ctx.beginPath(); [start, ...curve].forEach((p, i) => i ? ctx.lineTo(L.x(p.x), L.y(p.y)) : ctx.moveTo(L.x(p.x), L.y(p.y)))
      ctx.strokeStyle = color; ctx.lineWidth = dashed ? 1.4 : 2; ctx.setLineDash(dashed ? [5, 4] : []); ctx.stroke(); ctx.setLineDash([])
    }
    if (compare) drawLine(other.curve, P.compare, true)
    drawLine(active.curve, P.accent, false)
    ctx.fillStyle = P.muted; ctx.font = `10px ${font}`; ctx.textBaseline = 'top'
    dateTicks.forEach((t, i) => { ctx.textAlign = i === 0 ? 'left' : i === 2 ? 'right' : 'center'; ctx.fillText(fdate(t), L.x(t), L.y1 + 9) })
  }, [model, basis, compare], 260)
  const drawdownRef = useCanvas((ctx, w, h, font, P) => {
    const maxdd = Math.max(active.maxdd, compare ? other.maxdd : 0, 1)
    const L = layout(w, h, -maxdd * 1.1, 0)
    grid(ctx, L, ticks(-maxdd, 0, 3), v => money0(v), font, P)
    const points = [start, ...active.curve]
    ctx.beginPath(); ctx.moveTo(L.x0, L.y(0)); points.forEach(p => ctx.lineTo(L.x(p.x), L.y(-p.dd))); ctx.lineTo(L.x(xmax), L.y(0)); ctx.closePath(); ctx.fillStyle = P.badSoft; ctx.fill()
    ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(L.x(p.x), L.y(-p.dd)) : ctx.moveTo(L.x(p.x), L.y(-p.dd))); ctx.strokeStyle = P.bad; ctx.lineWidth = 1.5; ctx.stroke()
    if (compare) { ctx.beginPath(); [start, ...other.curve].forEach((p, i) => i ? ctx.lineTo(L.x(p.x), L.y(-p.dd)) : ctx.moveTo(L.x(p.x), L.y(-p.dd))); ctx.strokeStyle = P.compare; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]) }
  }, [model, basis, compare], 160)
  const inspect = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.type === 'pointermove' && e.pointerType !== 'mouse' && !e.buttons) return
    const rect = e.currentTarget.getBoundingClientRect()
    const t = xmin + Math.max(0, Math.min(1, (e.clientX - rect.left - 8) / (rect.width - 78))) * (xmax - xmin)
    let lo = 0, hi = model.times.length
    while (lo < hi) { const mid = (lo + hi) >>> 1; if (model.times[mid] <= t) lo = mid + 1; else hi = mid }
    setSelected(Math.max(0, lo - 1))
  }
  if (!model.times.length) return <Panel title="Equity and drawdown"><p>No closed trades match these filters.</p></Panel>
  const crosshair = <span className="tx-linked-cursor" style={{ left: `calc(${cursor * 100}% + ${8 - 78 * cursor}px)` }} />
  return <Panel title="Read the return. See the pressure." description={`${title} · closed-trade P&L and drawdown · USD`} className="tx-linked-performance" action={<label className="tx-compare-check"><input type="checkbox" checked={compare} onChange={e => onCompare(e.target.checked)} /> Compare costs</label>}>
    <div className="tx-cost-summary" aria-label="Full export cost comparison">
      <div><span>{grossLabel}</span><strong>{money(model.gross.net)}</strong></div>
      <div><span>{platform === 'nt' && model.sameTrades ? 'Commission impact' : 'Difference between exports'}</span><strong>{money(model.difference)}</strong></div>
      <div><span>{netLabel}</span><strong>{money(model.net.net)}</strong></div>
      <div><span>Worst drawdown · selected basis</span><strong className="negative">{money(-active.maxdd)}</strong></div>
    </div>
    <p className="tx-bench-note">{platform === 'nt' ? 'The gap compares the same trades before and after recorded commission. Slippage is not modelled.' : 'The TradeStation exports model slippage; both exclude commission. Differences between their ledgers may also reflect changed fills or trades.'} Hypothetical backtest results; not live performance.</p>
    <div className="tx-linked-heading"><strong>Cumulative P&L</strong><div className="tx-legend"><span><i style={{ background: palette.accent }} />{label}</span>{compare && <span><i className="tx-dashed-key" />{otherLabel}</span>}</div></div>
    <div className="tx-linked-plot" onPointerDown={inspect} onPointerMove={inspect}><canvas ref={equityRef} height={260} role="img" aria-label={`${label}: ending P&L ${money(active.net)}. Use the inspection slider below for individual dates.`} />{crosshair}</div>
    <div className="tx-linked-heading"><strong>Drawdown from prior peak</strong><span>Zero = at a new high · {label.toLowerCase()}</span></div>
    <div className="tx-linked-plot" onPointerDown={inspect} onPointerMove={inspect}><canvas ref={drawdownRef} height={160} role="img" aria-label={`Maximum closed-trade drawdown ${money(active.maxdd)}. Shared date selection with the P&L chart.`} />{crosshair}</div>
    <div className="tx-inspection" aria-label="Selected date values"><span className="tx-inspection-date">{fdate(time)}<small>{index === model.times.length - 1 ? 'Latest close' : index === 0 ? 'Start of export' : 'Closed trades through this date'}</small></span><dl><div><dt>{grossLabel}</dt><dd>{money(atGross.y)}</dd></div><div><dt>{netLabel}</dt><dd>{money(atNet.y)}</dd></div><div><dt>Drawdown · selected basis</dt><dd>{money(-atActive.dd)}</dd></div></dl></div>
    <div className="tx-inspection-controls"><Button variant="outline" size="icon" aria-label="Previous chart date" disabled={index === 0} onClick={() => setSelected(Math.max(0, index - 1))}><ArrowLeft size={15}/></Button><label className="tx-chart-slider"><span>Inspect date</span><input type="range" aria-label="Inspect performance date" aria-valuetext={`${fdate(time)}; ${grossLabel} ${money(atGross.y)}; ${netLabel} ${money(atNet.y)}; drawdown ${money(-atActive.dd)}`} min={0} max={model.times.length - 1} value={index} onChange={e => setSelected(+e.target.value)} /></label><Button variant="outline" size="icon" aria-label="Next chart date" disabled={index === model.times.length - 1} onClick={() => setSelected(Math.min(model.times.length - 1, index + 1))}><ArrowRight size={15}/></Button><Button variant="ghost" size="sm" onClick={() => setSelected(null)}><RotateCcw size={13}/> Latest</Button></div>
    <details className="tx-chart-data"><summary>Read selected date as a table</summary><table><caption>{fdate(time)} · cumulative values at or before this date</caption><thead><tr><th>Series</th><th>P&L</th><th>Drawdown</th></tr></thead><tbody><tr><th>{grossLabel}</th><td>{money(atGross.y)}</td><td>{money(-atGross.dd)}</td></tr><tr><th>{netLabel}</th><td>{money(atNet.y)}</td><td>{money(-atNet.dd)}</td></tr></tbody></table></details>
  </Panel>
}
