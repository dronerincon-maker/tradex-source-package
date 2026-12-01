export const ANALYSTS = [
  { id: 'graham', name: 'Graham', initials: 'BG', specialty: 'Margin of safety', description: 'Tests valuation against assets, earnings, and a margin of safety.', kind: 'LLM' },
  { id: 'buffett', name: 'Buffett', initials: 'WB', specialty: 'Business quality', description: 'Examines durable advantages, cash generation, and business quality.', kind: 'LLM' },
  { id: 'munger', name: 'Munger', initials: 'CM', specialty: 'Quality & discipline', description: 'Looks for resilient economics and reasons to avoid a weak thesis.', kind: 'LLM' },
  { id: 'pead', name: 'Earnings drift', initials: 'ED', specialty: 'Post-earnings momentum', description: 'A quantitative model for post-earnings announcement drift.', kind: 'QUANT' },
] as const
export type RunInput = { tickers: string; date: string; start: string; mode: 'cycle' | 'backtest'; model: string; analysts: string[]; capital: number; position: number; exposure: number }
export type ResearchSignal = { model_name: string; ticker: string; value: number; reasoning: string | null; abstained: boolean }
export type ResearchResult = { fund: string; asOf: string; universe: string[]; mode: 'cycle' | 'backtest'; capital: number; nav: number; dates: string[]; curve: number[]; benchmark: number[]; signals: ResearchSignal[]; weights: Record<string, number>; clamps: number; skipped: { ticker: string; reason: string }[]; model: string; version: string; sample?: boolean }
export type Job = { id: string; state: 'running' | 'complete' | 'failed' | 'cancelled'; startedAt: string; error?: string; result?: ResearchResult }
export type EngineStatus = { available: boolean; version?: string; credentials?: Record<string, boolean>; models?: { name: string; id: string; provider: string }[]; job?: Job | null; error?: string }

export function validateRun(input: unknown): RunInput {
  if (!input || typeof input !== 'object') throw new Error('Check your research settings and try again.')
  const v = input as RunInput
  if (typeof v.tickers !== 'string') throw new Error('Enter one to five US equity symbols.')
  const tickers = [...new Set(v.tickers.toUpperCase().split(/[\s,]+/).filter(Boolean))]
  if (!tickers.length || tickers.length > 5 || tickers.some(t => !/^[A-Z][A-Z0-9.-]{0,9}$/.test(t))) throw new Error('Enter one to five US equity symbols, separated by commas.')
  const validDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s
  if (!validDate(v.date) || v.date > new Date().toISOString().slice(0, 10) || v.date < '2000-01-01') throw new Error('Choose an as-of date between 2000 and today.')
  if (!['cycle', 'backtest'].includes(v.mode)) throw new Error('Choose a snapshot or a backtest.')
  if (v.mode === 'backtest' && (!validDate(v.start) || v.start < '2000-01-01' || v.start >= v.date || Date.parse(v.date) - Date.parse(v.start) > 31 * 86400000)) throw new Error('Keep this first backtest between 1 and 31 days.')
  if (!Array.isArray(v.analysts) || !v.analysts.length || v.analysts.length > 4 || new Set(v.analysts).size !== v.analysts.length || v.analysts.some(a => !ANALYSTS.some(x => x.id === a))) throw new Error('Select at least one research model.')
  if (typeof v.model !== 'string' || v.model.length > 100 || !/^[\w.-]+$/.test(v.model)) throw new Error('Select an available AI model.')
  if (![v.capital, v.position, v.exposure].every(Number.isFinite) || v.capital < 1000 || v.capital > 1000000 || v.position < 1 || v.position > 25 || v.exposure < 10 || v.exposure > 100 || v.position > v.exposure) throw new Error('Use capital of $1,000–$1,000,000, position exposure of 1–25%, and gross exposure of 10–100%.')
  return { tickers: tickers.join(','), date: v.date, start: v.mode === 'backtest' ? v.start : v.date, mode: v.mode, analysts: v.analysts, model: v.model, capital: v.capital, position: v.position, exposure: v.exposure }
}

export function allowLocalRequest(url: string, host: string | null, origin: string | null, method: string, enabled: boolean): boolean {
  if (!enabled || !host) return false
  try {
    const target = new URL(url)
    const local = new URL(`http://${host}`)
    const loopback = ['127.0.0.1', 'localhost', '[::1]']
    // Next may normalize request.url to localhost while preserving a 127.0.0.1 Host.
    if (!loopback.includes(local.hostname) || !loopback.includes(target.hostname) || target.port !== local.port || target.protocol !== 'http:') return false
    if (origin && origin !== local.origin) return false
    return method === 'GET' || origin === local.origin
  } catch { return false }
}
