import {describe,expect,it} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {PORTFOLIO,calendarPoints,equityTime,pnlAt,portfolioDomain,portfolioProvenance} from '../lib/portfolio';

describe('source-backed algorithm portfolio',()=>{
  it('publishes only the four reconciled ORB/Pivots reports',()=>{
    expect(PORTFOLIO.map(s=>s.id)).toEqual(['orb31','orb41','pivots','quantpivot']);
    expect(PORTFOLIO.reduce((sum,s)=>sum+s.data.trades,0)).toBe(6975);
    expect(createHash('sha256').update(readFileSync('lib/backtest-equity.json')).digest('hex')).toBe(portfolioProvenance.equitySha256);
  });
  for(const strategy of PORTFOLIO) for(const basis of ['net','gross'] as const) {
    it(`${strategy.id}/${basis}: exact source count, date coverage, P&L and fees`,()=>{
      const source=strategy.source[basis],view=strategy.data[basis],points=calendarPoints(view.equity);
      expect(view.equity).toHaveLength(source.matchedEquityPoints);
      expect(points).toHaveLength(source.trades+1);
      expect(points[0].value).toBe(0);
      expect(new Date(points[0].time).toISOString().slice(0,10)).toBe(source.firstExit);
      expect(new Date(points.at(-1)!.time).toISOString().slice(0,10)).toBe(source.lastExit);
      expect(points.at(-1)!.value).toBe(source.pnl);
      expect(view.netProfit).toBe(source.pnl);
      expect(view.commission).toBe(source.commission);
      expect(points.every((p,i)=>i===0||p.time>=points[i-1].time)).toBe(true);
    });
  }
  it('aligns by real calendar date instead of stretching each trade index',()=>{
    const series=PORTFOLIO.map(s=>calendarPoints(s.data.net.equity));
    expect(portfolioDomain(series)).toEqual([Date.UTC(2019,4,6),Date.UTC(2026,5,29)]);
    expect(series[1][0].time).toBe(Date.UTC(2020,5,1));
    expect(pnlAt(series[1],Date.UTC(2019,11,1))).toBeNull();
    expect(pnlAt(series[0],Date.UTC(2026,5,29))).toBeNull();
  });
  it('returns the final close for duplicate dates and holds through non-trading days',()=>{
    const points=calendarPoints([['1/2/2026',100],['1/2/2026',70],['1/5/2026',120]]);
    expect(pnlAt(points,equityTime('1/2/2026'))).toBe(70);
    expect(pnlAt(points,equityTime('1/3/2026'))).toBe(70);
    expect(pnlAt(points,equityTime('1/5/2026'))).toBe(120);
    expect(pnlAt(points,equityTime('1/6/2026'))).toBeNull();
    expect(pnlAt([],0)).toBeNull();
    expect(portfolioDomain([])).toEqual([0,1]);
  });
});
