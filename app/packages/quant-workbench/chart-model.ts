export type CurveObservation = { date: string; equity: number }
export type ChartMetric = 'equity' | 'drawdown'
export type ChartPoint = CurveObservation & { value: number; x: number; y: number }
export type EvidenceChartModel = {
  points: ChartPoint[]; line: string; area: string;
  domain: readonly [number, number]; ticks: { value: number; y: number }[];
  baselineY: number; left: number; right: number; top: number; bottom: number;
}

/** Geometry is independent of React and animation. Dates determine horizontal distance. */
export function evidenceChart(curve: readonly CurveObservation[], capital: number, metric: ChartMetric, width = 740): EvidenceChartModel {
  if (!curve.length || !Number.isFinite(capital) || capital <= 0) throw new Error('A funded account and observations are required.')
  const dates = curve.map(p => Date.parse(p.date))
  if (curve.some((p, i) => !Number.isFinite(p.equity) || p.equity < 0 || !Number.isFinite(dates[i]) || (i > 0 && dates[i] <= dates[i - 1]))) throw new Error('Chart observations must be finite and chronological.')
  let peak = capital
  const values = curve.map(p => { peak = Math.max(peak, p.equity); return metric === 'equity' ? p.equity : p.equity / peak - 1 })
  const baseline = metric === 'equity' ? capital : 0
  const low = Math.min(baseline, ...values), high = Math.max(baseline, ...values)
  const padding = Math.max((high - low) * .08, metric === 'equity' ? capital * .001 : .001)
  const domain: [number, number] = metric === 'equity' ? [Math.max(0, low - padding), high + padding] : [low - padding, 0]
  const left = 12, right = Math.max(width, 280) - 65, top = 32, bottom = 210
  const y = (value: number) => bottom - (value - domain[0]) / (domain[1] - domain[0]) * (bottom - top)
  const duration = dates.at(-1)! - dates[0]
  const points = curve.map((p, i) => ({ ...p, value: values[i], x: left + (duration ? (dates[i] - dates[0]) / duration : .5) * (right - left), y: y(values[i]) }))
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')
  return { points, line, area: `${line} L${points.at(-1)!.x},${y(baseline)} L${points[0].x},${y(baseline)} Z`, domain,
    ticks: [0, .5, 1].map(t => { const value = domain[1] - t * (domain[1] - domain[0]); return { value, y: y(value) } }), baselineY: y(baseline), left, right, top, bottom }
}

export function nearestObservation(points: readonly ChartPoint[], x: number): number {
  let lo = 0, hi = points.length - 1
  while (lo < hi) { const mid = Math.floor((lo + hi) / 2); if (points[mid].x < x) lo = mid + 1; else hi = mid }
  return lo > 0 && Math.abs(points[lo - 1].x - x) <= Math.abs(points[lo].x - x) ? lo - 1 : lo
}
