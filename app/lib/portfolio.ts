import {BACKTESTS, type EquityPoint} from './backtest-data';
import provenance from './portfolio-provenance.json';

export type PortfolioBasis = 'net' | 'gross';
export type PortfolioFamily = 'all' | 'orb' | 'pivots';
export type CalendarPoint = {time: number; value: number};

const presentation = [
  {id:'orb31', family:'orb', label:'ORB 3.1', style:'The fast opening range', color:'#9dcced', description:'A shorter holding window. Rules that keep the opening move from becoming an all-day decision.'},
  {id:'orb41', family:'orb', label:'ORB 4.1', style:'Room for the move', color:'#b9acf2', description:'A longer opening-range approach. Give the setup time to develop, with execution defined in advance.'},
  {id:'pivots', family:'pivots', label:'Pivots I', style:'Structure over impulse', color:'#7ac6b6', description:'Pivot-based conditions. A different framework for deciding when the market has a setup.'},
  {id:'quantpivot', family:'pivots', label:'Pivots II', style:'Another execution profile', color:'#d9c791', description:'The second pivot variant. Compare its trade frequency, holding time and drawdowns side by side.'},
] as const;

export const PORTFOLIO = presentation.map(item => {
  const data = BACKTESTS.find(strategy => strategy.id === item.id);
  if (!data) throw new Error(`Missing portfolio source: ${item.id}`);
  return {...item, data, source:provenance.reports[item.id]};
});
export type PortfolioStrategy = typeof PORTFOLIO[number];

/** Explicit UTC parsing keeps the same calendar across devices/time zones. */
export function equityTime(date: string): number {
  const [month, day, year] = date.split('/').map(Number);
  return Date.UTC(year, month - 1, day);
}
export function calendarPoints(equity: EquityPoint[]): CalendarPoint[] {
  if (!equity.length) return [];
  return [{time:equityTime(equity[0][0]), value:0}, ...equity.map(([date,value]) => ({time:equityTime(date), value}))];
}

/** Last closed trade on/before a day; never invent coverage outside a report. */
export function pnlAt(points: CalendarPoint[], time: number): number | null {
  if (!points.length || time < points[0].time || time > points[points.length - 1].time) return null;
  let lo = 0, hi = points.length;
  while (lo < hi) {const mid = (lo + hi) >>> 1; if (points[mid].time <= time) lo = mid + 1; else hi = mid;}
  return points[Math.max(0, lo - 1)].value;
}
export function portfolioDomain(series: CalendarPoint[][]): [number, number] {
  const populated = series.filter(points => points.length);
  if (!populated.length) return [0, 1];
  return [Math.min(...populated.map(points => points[0].time)), Math.max(...populated.map(points => points[points.length - 1].time))];
}
export const portfolioProvenance = provenance;
