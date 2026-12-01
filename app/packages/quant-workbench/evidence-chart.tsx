'use client'
import * as React from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { evidenceChart, nearestObservation, type ChartMetric } from './chart-model'
import type { Result } from './schema'

gsap.registerPlugin(useGSAP)
const dollars = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const percent = (n: number) => `${(n * 100).toFixed(2)}%`

/** One SVG per workbench. React owns data marks; GSAP controls only replay time. */
export function EvidenceChart({ result }: { result: Result }) {
  const root = React.useRef<HTMLDivElement>(null)
  const svg = React.useRef<SVGSVGElement>(null)
  const tween = React.useRef<gsap.core.Tween | null>(null)
  const [width, setWidth] = React.useState(740)
  const [metric, setMetric] = React.useState<ChartMetric>('equity')
  const [index, setIndex] = React.useState(result.curve.length - 1)
  const [playing, setPlaying] = React.useState(false)
  const [reduced, setReduced] = React.useState(false)
  const clip = React.useId().replace(/:/g, '')
  const model = React.useMemo(() => evidenceChart(result.curve, result.spec.capital, metric, width), [result, metric, width])
  const point = model.points[Math.min(index, model.points.length - 1)]
  const format = metric === 'equity' ? dollars : percent
  const holdout = result.sweep ? model.points.find(p => p.date >= result.sweep!.split_date) : undefined

  React.useEffect(() => {
    const el = root.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry.contentRect.width)))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const { contextSafe } = useGSAP(() => {
    const media = gsap.matchMedia()
    media.add({ reduce: '(prefers-reduced-motion: reduce)', normal: '(prefers-reduced-motion: no-preference)' }, context => {
      setReduced(!!context.conditions?.reduce)
      if (context.conditions?.reduce) { tween.current?.kill(); setPlaying(false); setIndex(result.curve.length - 1) }
    })
    const pause = () => { if (document.hidden) { tween.current?.pause(); setPlaying(false) } }
    document.addEventListener('visibilitychange', pause)
    return () => { media.revert(); document.removeEventListener('visibilitychange', pause); tween.current?.kill() }
  }, { scope: root, dependencies: [result], revertOnUpdate: true })

  function inspect(next: number) { tween.current?.pause(); setPlaying(false); setIndex(next) }
  const replay = contextSafe(() => {
    if (playing) { tween.current?.pause(); setPlaying(false); return }
    if (reduced) return
    tween.current?.kill()
    const clock = { index: index >= model.points.length - 1 ? 0 : index }
    setIndex(clock.index); setPlaying(true)
    tween.current = gsap.to(clock, { index: model.points.length - 1, duration: Math.max(1, 8 * (1 - clock.index / model.points.length)), ease: 'none',
      onUpdate: () => setIndex(Math.floor(clock.index)), onComplete: () => setPlaying(false) })
  })

  return <div ref={root} className="qx-equity" data-render-ready="true">
    <div className="qx-chart-tools"><div className="qx-chart-switch" aria-label="Chart metric">{(['equity', 'drawdown'] as const).map(value => <button key={value} aria-pressed={metric === value} onClick={() => { inspect(model.points.length - 1); setMetric(value) }}>{value === 'equity' ? 'Account equity' : 'Drawdown'}</button>)}</div><div className="qx-chart-playback"><button onClick={replay} disabled={reduced} aria-label={playing ? 'Pause equity replay' : 'Replay equity observations'}>{playing ? <Pause size={14}/> : <Play size={14}/>} {playing ? 'Pause' : 'Replay'}</button><button onClick={() => inspect(model.points.length - 1)} aria-label="Show final observation"><RotateCcw size={14}/></button></div></div>
    <div className="qx-chart-heading"><span>{metric === 'equity' ? 'Simulated equity · USD' : 'Decline from account peak · %'}</span><strong>{format(point.value)} <small>{point.date}</small></strong></div>
    <svg ref={svg} viewBox={`0 0 ${width} 245`} role="img" aria-label={`${metric === 'equity' ? 'Simulated account equity' : 'Account drawdown'} for ${result.data.label}. ${result.data.start} through ${result.data.end}. Use the observation slider to inspect exact values.`} onPointerDown={event => { const bounds = event.currentTarget.getBoundingClientRect(); inspect(nearestObservation(model.points, (event.clientX - bounds.left) / bounds.width * width)) }}>
      <defs><clipPath id={clip}><rect x={model.left - 2} y="0" width={Math.max(0, point.x - model.left + 3)} height="245"/></clipPath></defs>
      {holdout && <><rect x={holdout.x} y={model.top} width={model.right - holdout.x} height={model.bottom - model.top} fill="var(--qx-accent)" opacity=".06"/><line x1={holdout.x} x2={holdout.x} y1="22" y2={model.bottom} stroke="var(--qx-muted)" strokeDasharray="4 4"/><text x={model.right} y="15" textAnchor="end" fill="var(--qx-muted)" fontSize="11">Holdout region*</text></>}
      {model.ticks.map((tick, i) => <g key={i}><line x1={model.left} x2={model.right} y1={tick.y} y2={tick.y} stroke="var(--qx-line)" strokeDasharray="3 5"/><text x={model.right + 7} y={tick.y + 4} fill="var(--qx-muted)" fontSize="11">{metric === 'equity' ? `${(tick.value / 1000).toFixed(1)}k` : `${(tick.value * 100).toFixed(1)}%`}</text></g>)}
      <line x1={model.left} x2={model.right} y1={model.baselineY} y2={model.baselineY} stroke="var(--qx-muted)" strokeDasharray="5 5"/>
      <path d={model.line} fill="none" stroke="var(--qx-accent)" strokeWidth="1.4" opacity=".28"/>
      <g clipPath={`url(#${clip})`}><path d={model.area} fill="var(--qx-accent)" opacity=".08"/><path d={model.line} fill="none" stroke="var(--qx-accent)" strokeWidth="2"/></g>
      <line x1={point.x} x2={point.x} y1="25" y2={model.bottom} stroke="var(--qx-muted)" strokeDasharray="2 4"/><circle cx={point.x} cy={point.y} r="4" fill="var(--qx-accent)"/>
      <text x={model.left} y="236" fill="var(--qx-muted)" fontSize="11">{result.data.start}</text><text x={model.right} y="236" textAnchor="end" fill="var(--qx-muted)" fontSize="11">{result.data.end}</text>
    </svg>
    <label className="qx-date-scrubber">Inspect observation<input aria-label="Inspect backtest date" aria-valuetext={`${point.date}: ${format(point.value)}`} type="range" min="0" max={model.points.length - 1} value={index} onChange={e => inspect(+e.target.value)}/></label>
    <p className="qx-chart-note">{index + 1} / {model.points.length} observations · {metric === 'equity' ? `Dashed reference: starting capital ${dollars(result.spec.capital)}.` : 'Zero is the account high-water mark, including starting capital.'} {reduced ? 'Reduced motion: inspect using the slider.' : 'Tap the plot or use the keyboard slider. Replay is not live data.'}{holdout && ' *This full-period path carries training positions forward; independent holdout statistics below restart from cash.'}</p>
  </div>
}
