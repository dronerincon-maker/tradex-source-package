// Metadata for each NinjaTrader backtest export (QuantORB / Pivots / Skool Run).
// The equity curves themselves (full trade-by-trade resolution, no downsampling)
// live in ./backtest-equity.json: kept out of this file because a ~340KB
// array literal in a .ts source file is pathological for bundlers to parse.
import equityData from './backtest-equity.json'

export type EquityPoint = [string, number]

export type BacktestView = {
  label: string
  netProfit: number
  profitFactor: number
  maxDrawdown: number
  winRate: number
  sharpe: number
  avgTrade: number
  profitPerMonth: number
  commission: number
  equity: EquityPoint[]
}

export type BacktestStrategy = {
  id: string
  name: string
  instrument: string
  period: string
  trades: number
  engine: string
  gross: BacktestView
  net: BacktestView
}

const equity = equityData as unknown as Record<string, EquityPoint[]>

export const BACKTESTS: BacktestStrategy[] = [
  {
    id: 'orb41',
    name: 'QuantORB 4.1',
    instrument: 'MNQ futures · 15-min',
    period: 'Jun 2020 to Jun 2026',
    trades: 1862,
    engine: 'NinjaTrader backtest',
    gross: {
      label: 'No commissions',
      netProfit: 67037.5,
      profitFactor: 1.24,
      maxDrawdown: 5356,
      winRate: 51.66,
      sharpe: 0.46,
      avgTrade: 36.0,
      profitPerMonth: 921.01,
      commission: 0,
      equity: equity.orb41_gross,
    },
    net: {
      label: 'With commissions',
      netProfit: 58563.5,
      profitFactor: 1.2,
      maxDrawdown: 5585.9,
      winRate: 49.84,
      sharpe: 0.4,
      avgTrade: 31.45,
      profitPerMonth: 804.59,
      commission: 8474,
      equity: equity.orb41_net,
    },
  },
  {
    id: 'orb31',
    name: 'QuantORB 3.1',
    instrument: 'MNQ futures · 15-min',
    period: 'May 2019 to May 2026',
    trades: 2176,
    engine: 'NinjaTrader backtest',
    gross: {
      label: 'No commissions',
      netProfit: 103678.5,
      profitFactor: 1.27,
      maxDrawdown: 14094,
      winRate: 79.92,
      sharpe: 0.41,
      avgTrade: 47.65,
      profitPerMonth: 1228.51,
      commission: 0,
      equity: equity.orb31_gross,
    },
    net: {
      label: 'With commissions',
      netProfit: 55636.5,
      profitFactor: 1.14,
      maxDrawdown: 21070.4,
      winRate: 79.78,
      sharpe: 0.25,
      avgTrade: 25.57,
      profitPerMonth: 659.25,
      commission: 48042,
      equity: equity.orb31_net,
    },
  },
  {
    id: 'pivots',
    name: 'Quant Pivots I',
    instrument: 'MNQ futures · Pivot-anchored',
    period: 'May 2020 to Jun 2026',
    trades: 978,
    engine: 'NinjaTrader backtest',
    gross: {
      label: 'No commissions',
      netProfit: 46055.0,
      profitFactor: 1.42,
      maxDrawdown: 4317.0,
      winRate: 28.53,
      sharpe: 0.32,
      avgTrade: 47.09,
      profitPerMonth: 634.17,
      commission: 0,
      equity: equity.pivots_gross,
    },
    net: {
      label: 'With commissions',
      netProfit: 39009.8,
      profitFactor: 1.34,
      maxDrawdown: 4907.4,
      winRate: 28.53,
      sharpe: 0.27,
      avgTrade: 39.89,
      profitPerMonth: 537.16,
      commission: 7045.2,
      equity: equity.pivots_net,
    },
  },
  {
    id: 'quantpivot',
    name: 'Quant Pivots II',
    instrument: 'MNQ futures · Pivot-anchored (next-gen)',
    period: 'May 2020 to Jun 2026',
    trades: 1959,
    engine: 'NinjaTrader backtest',
    gross: {
      label: 'No commissions',
      netProfit: 94734.5,
      profitFactor: 1.44,
      maxDrawdown: 5993.0,
      winRate: 31.44,
      sharpe: 0.52,
      avgTrade: 48.36,
      profitPerMonth: 1304.47,
      commission: 0,
      equity: equity.quantpivot_gross,
    },
    net: {
      label: 'With commissions',
      netProfit: 83560.6,
      profitFactor: 1.38,
      maxDrawdown: 6619.5,
      winRate: 31.39,
      sharpe: 0.47,
      avgTrade: 42.65,
      profitPerMonth: 1150.61,
      commission: 11173.9,
      equity: equity.quantpivot_net,
    },
  },
  {
    id: 'skoolrun',
    name: 'Skool Run',
    instrument: 'MNQ futures · Session breakout',
    period: 'May 2020 to Jun 2026',
    trades: 1248,
    engine: 'NinjaTrader backtest',
    gross: {
      label: 'No commissions',
      netProfit: 59743.0,
      profitFactor: 1.42,
      maxDrawdown: 4808.5,
      winRate: 34.62,
      sharpe: 0.46,
      avgTrade: 47.87,
      profitPerMonth: 822.65,
      commission: 0,
      equity: equity.skoolrun_gross,
    },
    net: {
      label: 'With commissions',
      netProfit: 54485.7,
      profitFactor: 1.38,
      maxDrawdown: 4850.3,
      winRate: 34.54,
      sharpe: 0.43,
      avgTrade: 43.66,
      profitPerMonth: 750.25,
      commission: 5257.3,
      equity: equity.skoolrun_net,
    },
  },
]
