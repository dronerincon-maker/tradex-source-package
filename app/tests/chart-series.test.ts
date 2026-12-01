import {describe,it,expect} from 'vitest';
import {withDrawdown,calendarWindow,rsi,macd} from '../lib/chart-series';
import {PORTFOLIO,calendarPoints} from '../lib/portfolio';

describe('source-preserving equity inspection',()=>{
  it('measures drawdowns against zero origin, even when the first trade loses',()=>{
    const points=withDrawdown([-40,-10,50,20,-60,70].map((value,time)=>({time,value})));
    expect(points.map(p=>p.drawdown)).toEqual([-40,-10,0,-30,-110,0]);
    expect(points.map(p=>p.trade)).toEqual([0,1,2,3,4,5]);
  });
  it('retains a peak outside the selected calendar window',()=>{
    const full=withDrawdown([{time:Date.UTC(2020,0,1),value:500},{time:Date.UTC(2025,5,1),value:100},{time:Date.UTC(2026,4,1),value:300}]);
    const window=calendarWindow(full,1);
    expect(window.map(p=>p.drawdown)).toEqual([-400,-200]);
  });
  it('uses calendar years and clamps leap-day boundaries',()=>{
    const points=[{time:Date.UTC(2023,1,27)},{time:Date.UTC(2023,1,28)},{time:Date.UTC(2024,1,29)}];
    expect(calendarWindow(points,1)).toEqual(points.slice(1));
    expect(calendarWindow([],1)).toEqual([]);
    expect(calendarWindow(points,null)).toBe(points);
  });
  it('reproduces the published maximum closed-trade drawdown for every report',()=>{
    for(const strategy of PORTFOLIO)for(const basis of ['net','gross'] as const){
      const curve=withDrawdown(calendarPoints(strategy.data[basis].equity));
      expect(-Math.min(...curve.map(p=>p.drawdown))).toBeCloseTo(strategy.data[basis].maxDrawdown,1);
      expect(curve.at(-1)!.trade).toBe(strategy.data.trades);
    }
  });
});

describe('RSI and MACD with honest warm-up',()=>{
  it('matches a known Wilder RSI calculation',()=>{
    const closes=[44.34,44.09,44.15,43.61,44.33,44.83,45.10,45.42,45.84,46.08,45.89,46.03,45.61,46.28,46.28,46.00,46.03];
    const result=rsi(closes);
    expect(result.slice(0,14).every(v=>v===null)).toBe(true);
    expect(result[14]).toBeCloseTo(70.4641,3);
    expect(result[15]).toBeCloseTo(66.2496,3);
  });
  it('handles flat, rising, falling and short series',()=>{
    expect(rsi(Array(40).fill(100)).at(-1)).toBe(50);
    expect(rsi(Array.from({length:40},(_,i)=>i)).at(-1)).toBe(100);
    expect(rsi(Array.from({length:40},(_,i)=>100-i)).at(-1)).toBe(0);
    expect(rsi([1,2])).toEqual([null,null]);
    expect(macd([])).toEqual({line:[],signal:[],histogram:[]});
  });
  it('seeds MACD using full windows and preserves causal replay',()=>{
    const values=Array.from({length:100},(_,i)=>100+i);
    const full=macd(values),prefix=macd(values.slice(0,40));
    expect(full.line.slice(0,25).every(v=>v===null)).toBe(true);
    expect(full.line[25]).toBeCloseTo(7,8);
    expect(full.signal.slice(0,33).every(v=>v===null)).toBe(true);
    expect(full.signal[33]).toBeCloseTo(7,8);
    expect(full.histogram[33]).toBeCloseTo(0,8);
    expect(prefix.line).toEqual(full.line.slice(0,40));
    expect(prefix.signal).toEqual(full.signal.slice(0,40));
    expect(rsi(values.slice(0,40))).toEqual(rsi(values).slice(0,40));
  });
  it('rejects invalid input rather than drawing an invalid chart',()=>{
    expect(()=>rsi([1,NaN])).toThrow();expect(()=>rsi([1],0)).toThrow();
    expect(()=>macd([1],26,12)).toThrow();expect(()=>macd([Infinity])).toThrow();
  });
});
