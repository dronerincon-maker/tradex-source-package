import { describe, expect, it } from 'vitest'
import { evidenceChart, nearestObservation } from '../packages/quant-workbench/chart-model'
import { DEFAULT_SPEC, ResultSchema } from '../packages/quant-workbench/schema'

// Explicitly synthetic observations for chart invariants, never a performance claim.
const curve=[{date:'2024-01-02',equity:100},{date:'2024-01-03',equity:120},{date:'2024-01-05',equity:90},{date:'2024-01-08',equity:110}]
describe('QuantX evidence geometry',()=>{
  it('preserves time distance, exact observations, and starting capital',()=>{
    const m=evidenceChart(curve,100,'equity',740)
    expect(m.points.map(p=>p.value)).toEqual([100,120,90,110])
    expect(m.points[2].x-m.points[1].x).toBeCloseTo(2*(m.points[1].x-m.points[0].x))
    expect(m.baselineY).toBe(m.points[0].y)
    expect(m.domain[0]).toBeLessThan(90);expect(m.domain[1]).toBeGreaterThan(120)
  })
  it('calculates drawdown from initial capital and running peaks',()=>{
    const m=evidenceChart(curve,100,'drawdown')
    expect(m.points.map(p=>p.value)).toEqual([0,0,-.25,110/120-1])
    expect(m.domain[1]).toBe(0)
    expect(evidenceChart([{date:'2024-01-02',equity:90}],100,'drawdown').points[0].value).toBeCloseTo(-.1)
  })
  it('renders flat and single observations without NaN or an inverted scale',()=>{
    for(const metric of ['equity','drawdown'] as const){const m=evidenceChart([{date:'2024-01-02',equity:100}],100,metric,320);expect(m.line).not.toMatch(/NaN|Infinity/);expect(m.domain[1]).toBeGreaterThan(m.domain[0]);expect(m.points[0].x).toBeGreaterThan(m.left)}
  })
  it('selects the nearest observation and clamps taps outside the plot',()=>{
    const m=evidenceChart(curve,100,'equity')
    expect(nearestObservation(m.points,-10)).toBe(0);expect(nearestObservation(m.points,900)).toBe(3)
    expect(nearestObservation(m.points,m.points[2].x+1)).toBe(2)
  })
  it('rejects invalid, nonfinite, duplicate, and reversed observations',()=>{
    for(const rows of [[],[...curve].reverse(),[curve[0],curve[0]],[{date:'invalid',equity:100}],[{date:'2024-01-02',equity:NaN}]])expect(()=>evidenceChart(rows,100,'equity')).toThrow()
  })
  it('keeps every data point inside the mobile plotting bounds',()=>{
    const m=evidenceChart(curve,100,'equity',300)
    for(const point of m.points){expect(point.x).toBeGreaterThanOrEqual(m.left);expect(point.x).toBeLessThanOrEqual(m.right);expect(point.y).toBeGreaterThanOrEqual(m.top);expect(point.y).toBeLessThanOrEqual(m.bottom)}
  })
})
describe('Worker receipts at the browser boundary',()=>{
  const receipt={engine:'vectorbt',version:'1.1.0',spec:DEFAULT_SPEC,data:{kind:'demo',label:'DEMO fixture',sha256:'a'.repeat(64),bars:4,start:curve[0].date,end:curve[3].date,verified:false},metrics:{net_return:.1,max_drawdown:-.25,sharpe:null,end_value:110,closed_trades:0},curve,orders:[],caveats:['DEMO fixture']}
  it('accepts a consistent receipt',()=>expect(ResultSchema.safeParse(receipt).success).toBe(true))
  it('rejects conflicting final values and reordered dates',()=>{
    expect(ResultSchema.safeParse({...receipt,metrics:{...receipt.metrics,end_value:999}}).success).toBe(false)
    expect(ResultSchema.safeParse({...receipt,curve:[...curve].reverse()}).success).toBe(false)
  })
})
