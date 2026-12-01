'use client'
import * as React from 'react'
import type { ResearchResult } from '@/lib/hedge-fund/contracts'

export const usd = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
export const pct = (n: number) => `${n > 0 ? '+' : ''}${(n * 100).toFixed(2)}%`
export function ResearchChart({ result }: { result: ResearchResult }) {
  const [index, setIndex] = React.useState(result.dates.length - 1)
  const id = React.useId().replaceAll(':', '')
  const selected = Math.min(index, result.dates.length - 1)
  if (result.mode === 'cycle') return <div className="hf-snapshot"><span className="hf-kicker">AS-OF SNAPSHOT · {result.asOf}</span><h3>A view of the market.<br/>Not a performance history.</h3><p>This run starts with fresh simulated cash. Open Analyst views to inspect the reasoning, or choose Backtest to examine a period.</p><div><span>Simulated portfolio value</span><strong>{usd(result.nav)}</strong></div></div>
  const all = [...result.curve, ...result.benchmark, result.capital]
  const min = Math.min(...all), max = Math.max(...all), spread = Math.max(max - min, 100)
  const lo = min - spread * .18, hi = max + spread * .18
  const x = (i: number) => 20 + i / Math.max(1, result.dates.length - 1) * 630
  const y = (v: number) => 210 - (v - lo) / (hi - lo) * 180
  const line = (values: number[]) => values.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ')
  return <div className="hf-chart">
    <div className="hf-chart-label"><span><i/>Research desk <span className="hf-legend-benchmark"><i/>SPY benchmark</span></span><strong>{usd(result.curve[selected])} <small>{result.dates[selected]}</small></strong></div>
    <svg viewBox="0 0 730 260" role="img" aria-label={`${result.sample ? 'Fictional example. ' : 'Simulated backtest. '}Portfolio value from ${usd(result.curve[0])} to ${usd(result.nav)}. Use the date slider to inspect values.`}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--peri)" stopOpacity=".20"/><stop offset="1" stopColor="var(--peri)" stopOpacity="0"/></linearGradient></defs>
      {[0, 1, 2, 3].map(i => { const v = lo + (hi - lo) * i / 3; return <g key={i}><line x1="20" x2="650" y1={y(v)} y2={y(v)} stroke="var(--line)" strokeDasharray="3 5"/><text x="669" y={y(v) + 4}>{(v / 1000).toFixed(1)}k</text></g> })}
      <path d={`${line(result.curve)} L650,218 L20,218 Z`} fill={`url(#${id})`}/>
      <path d={line(result.benchmark)} fill="none" stroke="var(--slate-dim)" strokeWidth="1.5" strokeDasharray="5 6"/>
      <path d={line(result.curve)} fill="none" stroke="var(--peri)" strokeWidth="2.5" strokeLinejoin="round"/>
      <line x1={x(selected)} x2={x(selected)} y1="25" y2="218" stroke="var(--peri)" strokeOpacity=".3"/>
      <circle cx={x(selected)} cy={y(result.curve[selected])} r="5" fill="var(--plate)" stroke="var(--peri)" strokeWidth="2"/>
      <text x="20" y="249">{result.dates[0]}</text><text x="650" y="249" textAnchor="end">{result.dates.at(-1)}</text>
    </svg>
    <label className="hf-chart-scrub"><span>Inspect date</span><input aria-label="Inspect research date" type="range" min="0" max={result.dates.length - 1} value={selected} onChange={e => setIndex(+e.target.value)}/><span>{result.dates[selected]}</span></label>
    <p className="hf-chart-note">{result.sample ? 'Fictional values for interface exploration.' : 'Simulated portfolio values.'} Commissions and slippage excluded.</p>
  </div>
}
