import { stats, type NTrade, type CurvePoint } from './evidence'

/** Last completed trade at or before the selected time; never borrow a future value. */
export function pointAtOrBefore(curve: CurvePoint[], time: number): CurvePoint {
  let lo = 0, hi = curve.length
  while (lo < hi) { const mid = (lo + hi) >>> 1; if (curve[mid].x <= time) lo = mid + 1; else hi = mid }
  return lo ? curve[lo - 1] : { x: time, y: 0, dd: 0 }
}

export function performanceModel(netTrades: NTrade[], grossTrades: NTrade[]) {
  const net = stats(netTrades), gross = stats(grossTrades)
  const entries = [...netTrades, ...grossTrades].map(t => t.et)
  const times = [...new Set([...(entries.length ? [Math.min(...entries)] : []), ...net.curve.map(p => p.x), ...gross.curve.map(p => p.x)])].sort((a, b) => a - b)
  const sameTrades = netTrades.length === grossTrades.length && netTrades.every((t, i) => {
    const g = grossTrades[i]
    return t.et === g.et && t.xt === g.xt && t.side === g.side && t.qty === g.qty && t.ep === g.ep && t.xp === g.xp
  })
  return { net, gross, times, sameTrades, difference: +(gross.net - net.net).toFixed(2) }
}
