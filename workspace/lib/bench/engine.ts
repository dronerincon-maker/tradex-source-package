/**
 * Backtest bench engine — a TypeScript port of the "Backtrader Bench" artifact.
 *
 * Models backtrader's default broker: a market order placed in next() fills at the
 * NEXT bar's open, PercentSizer sizes on the close that generated the signal,
 * percent commission is charged on both sides, and equity is marked to market on
 * every bar's close. Indicator maths mirrors backtrader (Wilder smoothing for RSI,
 * population standard deviation for Bollinger bands). With the reference settings
 * (SMA 20/50, $10,000, 0.1 %, 90 % sizer, ORCL 2005–2014) the run reproduces
 * backtrader 1.9.78.123: final value 11,101.25, max drawdown 38.87 %, Sharpe 0.148.
 *
 * Sample data is backtrader's own ORCL daily file. It is an educational data set,
 * not a TradeXLabs system and not evidence of anything.
 */

export type Bar = [date: string, open: number, high: number, low: number, close: number, volume: number]
export type Line = (number | null)[]
export type StrategyKey = 'smacross' | 'emacross' | 'rsi' | 'bbands'
export type Params = Record<string, number>
export type Signal = 'buy' | 'sell' | null
export type ParamMeta = { k: string; l: string; min: number; max: number; step: number; v: number }
export type Built = { lines: Record<string, Line>; minperiod: number; oscillator?: boolean; signal: (i: number, inPosition: boolean) => Signal }
export type StrategyDef = { name: string; pyName: string; desc: string; params: ParamMeta[]; build: (bars: Bar[], p: Params) => Built; py: (p: Params) => string }
export type Broker = { cash: number; commission: number; percent: number; fractional: boolean }
export type ClosedTrade = { entryDate: string; exitDate: string; entryPrice: number; exitPrice: number; size: number; pnl: number; pnlGross: number; bars: number; ret: number }
export type Marker = { i: number; side: 'buy' | 'sell'; price: number }
export type Rejected = { i: number; date: string; reason: string }
export type OpenPosition = { i: number; date: string; price: number; size: number; fee: number }
export type Stats = { start: number; final: number; ret: number; cagr: number; maxdd: number; sharpe: number; trades: number; won: number; lost: number; winRate: number; profitFactor: number; avgTrade: number; avgBars: number; buyHoldFinal: number; buyHoldRet: number }
export type Result = { equity: number[]; ddSeries: number[]; trades: ClosedTrade[]; markers: Marker[]; rejected: Rejected[]; lines: Record<string, Line>; oscillator: boolean; openPosition: OpenPosition | null; stats: Stats }

// ---------- indicators ----------
export function sma(src: number[], n: number): Line {
  const out: Line = new Array(src.length).fill(null); let s = 0
  for (let i = 0; i < src.length; i++) { s += src[i]; if (i >= n) s -= src[i - n]; if (i >= n - 1) out[i] = s / n }
  return out
}
export function ema(src: number[], n: number): Line {
  const out: Line = new Array(src.length).fill(null); const k = 2 / (n + 1); let seed = 0
  for (let i = 0; i < src.length; i++) {
    if (i < n - 1) { seed += src[i]; continue }
    if (i === n - 1) { seed += src[i]; out[i] = seed / n; continue }
    out[i] = src[i] * k + (out[i - 1] as number) * (1 - k)
  }
  return out
}
/** Wilder RSI, as backtrader's RSI (SmoothedMovingAverage). */
export function rsi(src: number[], n: number): Line {
  const out: Line = new Array(src.length).fill(null); let up = 0, dn = 0
  for (let i = 1; i < src.length; i++) {
    const d = src[i] - src[i - 1]; const u = d > 0 ? d : 0, v = d < 0 ? -d : 0
    if (i <= n) { up += u; dn += v; if (i === n) { up /= n; dn /= n; out[i] = dn === 0 ? 100 : 100 - 100 / (1 + up / dn) } continue }
    up = (up * (n - 1) + u) / n; dn = (dn * (n - 1) + v) / n; out[i] = dn === 0 ? 100 : 100 - 100 / (1 + up / dn)
  }
  return out
}
export function stdev(src: number[], n: number, ma: Line): Line {
  const out: Line = new Array(src.length).fill(null)
  for (let i = n - 1; i < src.length; i++) { let s = 0; for (let j = i - n + 1; j <= i; j++) { const d = src[j] - (ma[i] as number); s += d * d } out[i] = Math.sqrt(s / n) }
  return out
}

function crossover(f: Line, s: Line): (i: number, pos: boolean) => Signal {
  let nzd: number | null = null
  return (i, pos) => {
    if (f[i] == null || s[i] == null) return null
    const d = (f[i] as number) - (s[i] as number); const prev = nzd; if (d !== 0) nzd = d; if (prev == null) return null
    if (!pos && prev < 0 && d > 0) return 'buy'; if (pos && prev > 0 && d < 0) return 'sell'; return null
  }
}
const crossPy = (cls: string, ind: string, p: Params) => `class ${cls}(bt.Strategy):
    params = dict(fast=${p.fast}, slow=${p.slow})

    def __init__(self):
        ${ind.toLowerCase()}_fast = bt.ind.${ind}(period=self.p.fast)
        ${ind.toLowerCase()}_slow = bt.ind.${ind}(period=self.p.slow)
        self.crossover = bt.ind.CrossOver(${ind.toLowerCase()}_fast, ${ind.toLowerCase()}_slow)

    def next(self):
        if not self.position and self.crossover > 0:
            self.buy()
        elif self.position and self.crossover < 0:
            self.close()`

export const STRATEGIES: Record<StrategyKey, StrategyDef> = {
  smacross: {
    name: 'SMA Crossover', pyName: 'SmaCross',
    desc: 'Buy when the fast simple moving average crosses above the slow one, close the position when it crosses back below. The canonical backtrader quickstart strategy.',
    params: [{ k: 'fast', l: 'Fast period', min: 3, max: 60, step: 1, v: 20 }, { k: 'slow', l: 'Slow period', min: 10, max: 250, step: 1, v: 50 }],
    build(bars, p) { const c = bars.map(b => b[4]); const f = sma(c, p.fast), s = sma(c, p.slow); return { lines: { ['SMA ' + p.fast]: f, ['SMA ' + p.slow]: s }, minperiod: p.slow, signal: crossover(f, s) } },
    py: p => crossPy('SmaCross', 'SMA', p),
  },
  emacross: {
    name: 'EMA Crossover', pyName: 'EmaCross',
    desc: 'Same crossover logic on exponential moving averages, which weight recent bars more heavily and react sooner.',
    params: [{ k: 'fast', l: 'Fast period', min: 3, max: 60, step: 1, v: 12 }, { k: 'slow', l: 'Slow period', min: 10, max: 250, step: 1, v: 26 }],
    build(bars, p) { const c = bars.map(b => b[4]); const f = ema(c, p.fast), s = ema(c, p.slow); return { lines: { ['EMA ' + p.fast]: f, ['EMA ' + p.slow]: s }, minperiod: p.slow, signal: crossover(f, s) } },
    py: p => crossPy('EmaCross', 'EMA', p),
  },
  rsi: {
    name: 'RSI Mean Reversion', pyName: 'RsiReversion',
    desc: 'Mean reversion. Buy when Wilder RSI drops below the lower bound, close when it climbs above the upper bound.',
    params: [{ k: 'period', l: 'RSI period', min: 2, max: 50, step: 1, v: 14 }, { k: 'low', l: 'Buy below', min: 5, max: 50, step: 1, v: 30 }, { k: 'high', l: 'Sell above', min: 50, max: 95, step: 1, v: 70 }],
    build(bars, p) {
      const c = bars.map(b => b[4]); const r = rsi(c, p.period)
      return { lines: { ['RSI ' + p.period]: r }, oscillator: true, minperiod: p.period, signal(i, pos) { const v = r[i]; if (v == null) return null; if (!pos && v < p.low) return 'buy'; if (pos && v > p.high) return 'sell'; return null } }
    },
    py: p => `class RsiReversion(bt.Strategy):
    params = dict(period=${p.period}, low=${p.low}, high=${p.high})

    def __init__(self):
        self.rsi = bt.ind.RSI(period=self.p.period)

    def next(self):
        if not self.position and self.rsi < self.p.low:
            self.buy()
        elif self.position and self.rsi > self.p.high:
            self.close()`,
  },
  bbands: {
    name: 'Bollinger Breakout', pyName: 'BollingerBreakout',
    desc: 'Breakout. Buy when the close pushes above the upper Bollinger band, close when it falls back under the middle band.',
    params: [{ k: 'period', l: 'Band period', min: 5, max: 100, step: 1, v: 20 }, { k: 'dev', l: 'Std deviations', min: 0.5, max: 4, step: 0.1, v: 2 }],
    build(bars, p) {
      const c = bars.map(b => b[4]); const m = sma(c, p.period), sd = stdev(c, p.period, m)
      const top = m.map((v, i) => v == null ? null : v + p.dev * (sd[i] as number)), bot = m.map((v, i) => v == null ? null : v - p.dev * (sd[i] as number))
      return { lines: { Upper: top, Mid: m, Lower: bot }, minperiod: p.period, signal(i, pos) { if (m[i] == null) return null; if (!pos && c[i] > (top[i] as number)) return 'buy'; if (pos && c[i] < (m[i] as number)) return 'sell'; return null } }
    },
    py: p => `class BollingerBreakout(bt.Strategy):
    params = dict(period=${p.period}, devfactor=${p.dev})

    def __init__(self):
        self.bb = bt.ind.BollingerBands(period=self.p.period, devfactor=self.p.devfactor)

    def next(self):
        if not self.position and self.data.close > self.bb.top:
            self.buy()
        elif self.position and self.data.close < self.bb.mid:
            self.close()`,
  },
}
export const STRATEGY_KEYS = Object.keys(STRATEGIES) as StrategyKey[]
export const defaultParams = (key: StrategyKey): Params => Object.fromEntries(STRATEGIES[key].params.map(p => [p.k, p.v]))

export type BenchState = { key: StrategyKey; params: Params; cash: number; comm: number; percent: number; fractional: boolean; from: number; to: number }
export const DATA_YEARS = { from: 2005, to: 2014 }
export const DEFAULT_STATE: BenchState = { key: 'smacross', params: defaultParams('smacross'), cash: 10000, comm: 0.1, percent: 90, fractional: true, from: 2005, to: 2014 }
/** True when the settings match the reference run verified against backtrader 1.9.78.123. */
export const isReference = (s: BenchState) => s.key === 'smacross' && s.params.fast === 20 && s.params.slow === 50 && s.cash === 10000 && s.comm === 0.1 && s.percent === 90 && s.fractional && s.from === 2005 && s.to === 2014
export const REFERENCE_FINAL = 11101.25

export function selectBars(all: Bar[], from: number, to: number): Bar[] {
  return all.filter(b => b[0] >= from + '-01-01' && b[0] < to + '-12-31')
}

export function runBacktest(bars: Bar[], stratKey: StrategyKey, params: Params, broker: Broker): Result {
  const S = STRATEGIES[stratKey].build(bars, params)
  const comm = broker.commission, pct = broker.percent / 100
  let cash = broker.cash, size = 0, entry: OpenPosition | null = null
  let pending: { side: 'buy'; size: number } | { side: 'sell' } | null = null
  const equity: number[] = [], trades: ClosedTrade[] = [], markers: Marker[] = [], rejected: Rejected[] = []
  for (let i = 0; i < bars.length; i++) {
    const [d, o, , , c] = bars[i]
    if (pending) { // execute at this bar's open
      if (pending.side === 'buy') {
        const cost = pending.size * o, fee = cost * comm
        if (pending.size > 0 && cost + fee <= cash) { cash -= cost + fee; size = pending.size; entry = { i, date: d, price: o, size, fee }; markers.push({ i, side: 'buy', price: o }) }
        else rejected.push({ i, date: d, reason: 'Insufficient cash' })
      } else if (entry) {
        const val = size * o, fee = val * comm; cash += val - fee
        const pnl = val - entry.size * entry.price - entry.fee - fee; const pnlGross = val - entry.size * entry.price
        trades.push({ entryDate: entry.date, exitDate: d, entryPrice: entry.price, exitPrice: o, size, pnl, pnlGross, bars: i - entry.i, ret: pnl / (entry.size * entry.price) })
        markers.push({ i, side: 'sell', price: o }); size = 0; entry = null
      }
      pending = null
    }
    equity.push(cash + size * c)
    const sig = S.signal(i, size > 0)
    if (sig === 'buy') pending = { side: 'buy', size: broker.fractional ? cash * pct / c : Math.floor(cash * pct / c) }
    else if (sig === 'sell') pending = { side: 'sell' }
  }
  const start = broker.cash, final = equity[equity.length - 1] ?? start
  let peak = -Infinity, maxdd = 0; const ddSeries: number[] = []
  for (const v of equity) { if (v > peak) peak = v; const dd = (peak - v) / peak * 100; ddSeries.push(dd); if (dd > maxdd) maxdd = dd }
  const rets: number[] = []; for (let i = 1; i < equity.length; i++) rets.push(equity[i] / equity[i - 1] - 1)
  const mean = rets.length ? rets.reduce((a, b) => a + b, 0) / rets.length : 0
  const sd = rets.length ? Math.sqrt(rets.reduce((a, b) => a + (b - mean) ** 2, 0) / rets.length) : 0
  const sharpe = sd === 0 ? 0 : (mean / sd) * Math.sqrt(252)
  const years = bars.length > 1 ? (new Date(bars[bars.length - 1][0]).getTime() - new Date(bars[0][0]).getTime()) / (365.25 * 864e5) : 1
  const cagr = years > 0 ? (Math.pow(final / start, 1 / years) - 1) * 100 : 0
  const won = trades.filter(t => t.pnl > 0), lost = trades.filter(t => t.pnl <= 0)
  const grossWin = won.reduce((a, t) => a + t.pnl, 0), grossLoss = -lost.reduce((a, t) => a + t.pnl, 0)
  const bh = bars.length ? start / bars[0][1] * bars[bars.length - 1][4] : start
  return {
    equity, ddSeries, trades, markers, rejected, lines: S.lines, oscillator: !!S.oscillator, openPosition: size > 0 && entry ? { ...entry, size } : null,
    stats: {
      start, final, ret: (final / start - 1) * 100, cagr, maxdd, sharpe, trades: trades.length, won: won.length, lost: lost.length,
      winRate: trades.length ? won.length / trades.length * 100 : 0, profitFactor: grossLoss === 0 ? (grossWin > 0 ? Infinity : 0) : grossWin / grossLoss,
      avgTrade: trades.length ? trades.reduce((a, t) => a + t.pnl, 0) / trades.length : 0, avgBars: trades.length ? trades.reduce((a, t) => a + t.bars, 0) / trades.length : 0,
      buyHoldFinal: bh, buyHoldRet: (bh / start - 1) * 100,
    },
  }
}

/** Order log rebuilt from fills so the cash trail can be shown. */
export type OrderRow = Marker & { size: number; fee: number; cash: number }
export function orderLog(R: Result, s: BenchState): OrderRow[] {
  const trail: OrderRow[] = []; let c = s.cash; let k = 0
  for (const m of R.markers) {
    const t = R.trades[k]
    if (m.side === 'buy') { const size = t ? t.size : (R.openPosition ? R.openPosition.size : 0); const cost = size * m.price; const fee = cost * s.comm / 100; c -= cost + fee; trail.push({ ...m, size, fee, cash: c }) }
    else if (t) { const val = t.size * m.price; const fee = val * s.comm / 100; c += val - fee; trail.push({ ...m, size: t.size, fee, cash: c }); k++ }
  }
  return trail
}

/** The same run, as a backtrader script. */
export function pyScript(s: BenchState): string {
  const def = STRATEGIES[s.key]
  const commission = (s.comm / 100).toPrecision(3).replace(/0+$/, '').replace(/\.$/, '')
  return `import datetime
import backtrader as bt


${def.py(s.params)}


cerebro = bt.Cerebro()
data = bt.feeds.YahooFinanceCSVData(
    dataname='datas/orcl-1995-2014.txt',
    fromdate=datetime.datetime(${s.from}, 1, 1),
    todate=datetime.datetime(${s.to}, 12, 31),  # exclusive
    adjclose=False,
)
cerebro.adddata(data)
cerebro.addstrategy(${def.pyName})
cerebro.broker.setcash(${s.cash})
cerebro.broker.setcommission(commission=${commission})
cerebro.addsizer(bt.sizers.${s.fractional ? 'PercentSizer' : 'PercentSizerInt'}, percents=${s.percent})
cerebro.addanalyzer(bt.analyzers.DrawDown, _name='dd')
cerebro.addanalyzer(bt.analyzers.TradeAnalyzer, _name='trades')
cerebro.addanalyzer(bt.analyzers.SharpeRatio, _name='sharpe',
                    timeframe=bt.TimeFrame.Days, riskfreerate=0, annualize=True)

print('Start value: %.2f' % cerebro.broker.getvalue())
result = cerebro.run()[0]
print('Final value: %.2f' % cerebro.broker.getvalue())
print('Max drawdown: %.2f%%' % result.analyzers.dd.get_analysis().max.drawdown)
print('Sharpe: %.3f' % result.analyzers.sharpe.get_analysis()['sharperatio'])
cerebro.plot()
`
}

// ---------- formatting ----------
export const fmtMoney = (v: number) => (v < 0 ? '−' : '') + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const fmtPct = (v: number, d = 1) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(d) + '%'
export const fmtNum = (v: number, d = 2) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const shortDate = (d: string) => { const [y, m, dd] = d.split('-'); return MON[+m - 1] + ' ' + (+dd) + ', ' + y }
export function niceTicks(lo: number, hi: number, n: number): number[] {
  const span = hi - lo || 1; const raw = span / n; const p = Math.pow(10, Math.floor(Math.log10(raw))); const m = raw / p
  const step = (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p; const out: number[] = []
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(10))
  return out
}
