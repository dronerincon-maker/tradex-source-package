/**
 * Evidence bench data model — a TypeScript port of the "TradeXLabs Evidence Bench" artifact.
 *
 * Every figure comes from a NinjaTrader 8 or TradeStation strategy export in the data
 * folders (~/Downloads/DATA for …), trade by trade, and is recomputed from that trade
 * list before it is shown. The exports live in /public/data/evidence-runs.json.
 *
 * Traps that the copy states and never smooths over:
 * - TradeStation "Commissions" workbooks model SLIPPAGE, commission field is zero.
 * - ORB Settings.csv says start 1/1/2013; the first trade is 6 May 2019.
 * - NinjaTrader "percent profitable" must not be published as a rate.
 * - TS sizing is a fixed 10 contracts; NT sizes by $1,000 risk per trade. Not comparable.
 */

/** [entryMin, exitMin, side, qty, entryPx, exitPx, net, cost, exitName, entryName, bars, mae, mfe] — minutes since epoch UTC. */
export type RawTrade = [number, number, number, number, number, number, number, number, string, string, number, number, number]
export type SummaryValue = string | number | (string | number | null)[]
export type Summary = Record<string, SummaryValue>
export type Verify = { net: number; maxdd: number; wins: number; losses: number; even: number; pf: number; n: number }
export type Run = {
  name: string; platform: string; instrument: string; bar: string; label: string
  summary: { comm: Summary; nocomm: Summary }
  settings: Record<string, string | number>
  trades: RawTrade[]; trades_nocomm?: RawTrade[]
  files: string[]; folder: string
  verify: { comm: Verify; nocomm: Verify }
  annual?: { comm: (number | string)[][]; nocomm?: (number | string)[][] }
}
export type EvidenceData = { runs: Record<string, Run>; empty_sources: string[] }

export type SysKey = 'orb41' | 'meta' | 'skool' | 'piv' | 'orb'
export type PlatKey = 'nt' | 'ts'
export type Cost = 'comm' | 'nocomm'
export type Side = 'all' | 'long' | 'short'

export const SYS: Record<SysKey, { name: string; bar: string; ts: boolean }> = {
  orb41: { name: 'QuantORB 4.1', bar: '15-min', ts: false },
  meta: { name: 'Quant Pivots II', bar: '1-min', ts: true },
  skool: { name: 'Session Run', bar: '1-min', ts: true },
  piv: { name: 'Quant Pivots I', bar: '1-min', ts: true },
  orb: { name: 'QuantORB 3.1', bar: '15-min', ts: false },
}
export const SYS_KEYS = Object.keys(SYS) as SysKey[]
export const SUITE: SysKey[] = ['orb41', 'meta', 'skool', 'piv', 'orb']
export const PLAT: Record<PlatKey, string> = { nt: 'NinjaTrader 8', ts: 'TradeStation' }

/** Stationary-bootstrap experiment on QuantORB 3.1 net (tradex-orb31-net-monte-carlo.json, 7 Sep 2026). Related evidence only. */
export const MC = {
  method: 'Stationary circular block bootstrap of closed-trade dollar P&L; linear interpolated percentiles',
  limitations: 'Conditional resampling experiment, not forward testing or a forecast. No compounding, capital, margin, firm rules or intratrade risk model.',
  config: { horizon: 100, block: 5, extraCost: 0, seed: 42026, runs: 1000 },
  lossShare: 29.5,
  endpoints: { p5: -5410.8, p25: -545.7, p50: 2225, p75: 5312.3, p95: 9546.5, min: -20816.4, max: 18541.9 },
  drawdown: { p50: 4518.3, p75: 6103.8, p95: 8845.3, max: 23256.9 },
}

export type NTrade = { et: number; xt: number; side: number; qty: number; ep: number; xp: number; net: number; cost: number; xname: string; ename: string; mae: number; mfe: number }
export type CurvePoint = { x: number; y: number; dd: number }
export type RunStats = { net: number; maxdd: number; pf: number | null; w: number; l: number; e: number; n: number; avg: number; avgW: number; avgL: number; largestL: number; largestW: number; cost: number; curve: CurvePoint[]; gp: number; gl: number }

export const runKey = (plat: PlatKey, sys: SysKey) => `${plat}_${sys}`

export function tradesFor(r: Run, plat: PlatKey, cost: Cost): NTrade[] {
  const src = plat === 'ts' && cost === 'nocomm' && r.trades_nocomm ? r.trades_nocomm : r.trades
  return src.map(t => ({
    et: t[0], xt: t[1], side: t[2], qty: t[3], ep: t[4], xp: t[5],
    net: plat === 'nt' && cost === 'nocomm' ? +(t[6] + t[7]).toFixed(2) : t[6],
    cost: cost === 'nocomm' ? 0 : t[7], xname: t[8], ename: t[9], mae: t[11], mfe: t[12],
  }))
}
export const bySide = (ts: NTrade[], side: Side) => side === 'all' ? ts : ts.filter(t => side === 'long' ? t.side > 0 : t.side < 0)

export function stats(ts: Pick<NTrade, 'net' | 'cost' | 'xt'>[]): RunStats {
  let cum = 0, peak = 0, mdd = 0, gp = 0, gl = 0, w = 0, l = 0, e = 0, largestL = 0, largestW = 0, cost = 0; const curve: CurvePoint[] = []
  for (const t of ts) {
    cum += t.net; peak = Math.max(peak, cum); mdd = Math.max(mdd, peak - cum); curve.push({ x: t.xt || 0, y: +cum.toFixed(2), dd: +(peak - cum).toFixed(2) })
    if (t.net > 0) { w++; gp += t.net; largestW = Math.max(largestW, t.net) } else if (t.net < 0) { l++; gl += t.net; largestL = Math.min(largestL, t.net) } else e++
    cost += t.cost
  }
  return { net: +cum.toFixed(2), maxdd: +mdd.toFixed(2), pf: gl ? gp / -gl : null, w, l, e, n: ts.length, avg: ts.length ? cum / ts.length : 0, avgW: w ? gp / w : 0, avgL: l ? gl / l : 0, largestL, largestW, cost: +cost.toFixed(2), curve, gp, gl }
}

export const sideCol = (side: Side) => side === 'all' ? 0 : side === 'long' ? 1 : 2
export function sumVal(r: Run, cost: Cost, side: Side, key: string): string | number | null {
  const v = r.summary[cost][key]; if (v == null) return null
  return Array.isArray(v) ? v[sideCol(side)] : v
}
export function costLabel(plat: PlatKey, cost: Cost) {
  if (cost === 'nocomm') return 'no commission, no slippage'
  return plat === 'nt' ? 'commission per NinjaTrader Brokerage Monthly template, slippage 0' : 'slippage as modelled by TradeStation, commission 0'
}
export function costNote(plat: PlatKey, cost: Cost) {
  if (cost === 'nocomm') return 'Gross of all costs. Shown for comparison, not as a result.'
  return plat === 'nt' ? 'Commission from the NinjaTrader Brokerage Monthly template. Slippage not modelled.' : 'TradeStation export models slippage only; its commission field is zero.'
}
export function limitations(sys: SysKey, plat: PlatKey, cost: Cost, side: Side): string[] {
  const lim = ['Hypothetical performance has inherent limitations and does not represent actual trading. It does not predict future results.']
  if (plat === 'nt') lim.push('Slippage is not modelled. Fills use NinjaTrader standard order-fill resolution on historical bars.')
  if (plat === 'ts') lim.push('The workbook labelled “Commissions” models slippage but no commission; the two TradeStation runs are therefore gross of commission in both cost settings.')
  if (sys === 'orb') lim.push('The settings file lists a 1 Jan 2013 start date, but the first trade is 6 May 2019. Position size varies per trade under a $1,000 risk-per-trade rule, so trade sizes are not constant.')
  if (sys === 'orb41') lim.push('No settings file was exported for this run; bar size and instrument are read from the trade list. Position size varies per trade.')
  if (sys === 'skool') lim.push('This export runs the QuantPivot code with only its ORB entries enabled; it is the funnel’s “Session Run”, not a separate codebase.')
  if (plat === 'ts') lim.push('TradeStation sizing is a fixed 10 contracts, so these figures are not comparable in scale with the NinjaTrader runs of the same system.')
  if (cost === 'nocomm') lim.push('Gross figures are a comparison baseline only. The cost-inclusive view is the one that may be published.')
  if (side !== 'all') lim.push('A single direction is a subset of the tested system and is shown for inspection, not as a standalone result.')
  return lim
}

export type SuiteStrip = { n: number; net: number; gp: number; gl: number; cost: number; dds: [string, number][] }
export function suiteStrip(data: EvidenceData): SuiteStrip {
  let n = 0, net = 0, gp = 0, gl = 0, cost = 0; const dds: [string, number][] = []
  for (const k of SUITE) {
    const r = data.runs['nt_' + k]; if (!r) continue
    const v = r.verify.comm; n += v.n; net += v.net
    const st = stats(r.trades.map(t => ({ net: t[6], cost: t[7], xt: t[1] }))); gp += st.gp; gl += st.gl; cost += st.cost; dds.push([SYS[k].name, v.maxdd])
  }
  return { n, net, gp, gl, cost, dds }
}

// ---------- formatting ----------
export const money = (v: number) => (v < 0 ? '−' : '') + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const money0 = (v: number) => (v < 0 ? '−' : '') + '$' + Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: 0 })
export const num = (v: number, d = 2) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const dt = (m: number) => new Date(m * 60000)
export const fdate = (m: number) => { const d = dt(m); return d.getUTCDate() + ' ' + MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear() }
export const ftime = (m: number) => { const d = dt(m); return fdate(m) + ' ' + String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0') }

/** Format a platform-summary cell using the row label to decide money / percent / count. */
export function fmtCell(k: string, v: unknown, plat: PlatKey): string {
  if (v == null || v === '') return '—'
  if (typeof v === 'string') return v.length > 28 ? v.slice(0, 28) + '…' : v
  if (typeof v !== 'number') return String(v)
  const K = k.toLowerCase()
  if (/percent|% |ratio avg|coefficient/.test(K) && Math.abs(v) <= 1.5 && plat === 'ts') return num(v * 100, 2) + '%'
  if (/return on|rate of return/.test(K)) return num(v * 100, 2) + '%'
  if (/profit|loss|drawdown|commission|slippage|fee|trade\b|winner|loser|account|mae|mfe|etd|capital|credit|p\/l|monthly return|deviation of monthly/.test(K) && !/factor|number|#|ratio|percent|bars|consec|max\. shares|total shares|time|days/.test(K)) return money(v)
  if (Number.isInteger(v)) return v.toLocaleString()
  return num(v, 2)
}

export const DISCLOSURE = 'Past performance is not indicative of future results. Backtested and hypothetical performance has inherent limitations and does not represent actual trading. TradeX Labs provides software tools, not financial advice. Trading futures and leveraged products involves substantial risk of loss and is not suitable for every person.'
