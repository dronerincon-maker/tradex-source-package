export type Trade = { id: number; date: string; symbol: string; side: string; setup: string; pnl: number; followed: boolean; notes: string }
export type Saved = { trades: Trade[]; checks: boolean[]; mood: string; focus: string; completed: string[]; name: string; risk: number; startingBalance: number; lossFloor: number; accountName: string; sessionDate: string }
export const initial: Saved = {
  trades: [
    { id: 1, date: '2026-09-04', symbol: 'NQ', side: 'Long', setup: 'Opening range breakout', pnl: 625, followed: true, notes: 'Waited for the retest. Scaled at the planned target.' },
    { id: 2, date: '2026-09-04', symbol: 'ES', side: 'Short', setup: 'Liquidity sweep', pnl: -250, followed: true, notes: 'Invalidation hit. Accepted the planned loss.' },
    { id: 3, date: '2026-09-03', symbol: 'NQ', side: 'Long', setup: 'Opening range breakout', pnl: 450, followed: true, notes: 'Clean entry after confirmation.' },
    { id: 4, date: '2026-09-02', symbol: 'ES', side: 'Long', setup: 'Liquidity sweep', pnl: -300, followed: false, notes: 'Entered before confirmation. Review the trigger.' },
    { id: 5, date: '2026-09-01', symbol: 'NQ', side: 'Short', setup: 'Opening range breakout', pnl: 800, followed: true, notes: 'Followed the plan through the full session.' },
  ], checks: [true, true, false, false], mood: '', focus: '', completed: [], name: 'Chase', risk: 250, startingBalance: 50000, lossFloor: 47500, accountName: 'Sample evaluation', sessionDate: '',
}

export type WorkspaceConfig = Pick<Saved, 'name' | 'startingBalance' | 'lossFloor' | 'accountName' | 'risk'>
export const localDate = () => new Date().toLocaleDateString('en-CA')

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
export function validateConfig(config: WorkspaceConfig): string | null {
  if (!config.name.trim() || !config.accountName.trim()) return 'Add your name and an account label.'
  if (!finite(config.startingBalance) || config.startingBalance < 1000 || config.startingBalance > 10000000) return 'Enter a starting balance between $1,000 and $10,000,000.'
  if (!finite(config.lossFloor) || config.lossFloor < 0 || config.lossFloor >= config.startingBalance) return 'The static loss floor must be below the starting balance and at least zero.'
  if (!finite(config.risk) || config.risk < 1 || config.risk > config.startingBalance-config.lossFloor) return 'Risk per trade must fit within the account’s starting loss allowance.'
  return null
}

/** Validate persisted data before it reaches financial calculations or rendering. */
export function parseSaved(value: unknown): Saved | null {
  if (!value || typeof value !== 'object' || !('trades' in value) || !('checks' in value) || !('name' in value) || !('risk' in value)) return null
  const d = { ...initial, ...value } as Saved
  if (typeof d.name !== 'string' || typeof d.accountName !== 'string' || typeof d.sessionDate !== 'string' || !finite(d.risk) || d.risk < 1 || validateConfig({...d,risk:1})) return null
  if (!Array.isArray(d.trades) || !d.trades.every(t => t && finite(t.id) && typeof t.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.date) && typeof t.symbol === 'string' && ['Long','Short'].includes(t.side) && typeof t.setup === 'string' && finite(t.pnl) && typeof t.followed === 'boolean' && typeof t.notes === 'string')) return null
  if (new Set(d.trades.map(t=>t.id)).size !== d.trades.length) return null
  if (!Array.isArray(d.checks) || d.checks.length !== 4 || !d.checks.every(v=>typeof v==='boolean')) return null
  if (!Array.isArray(d.completed) || !d.completed.every(v=>typeof v==='string') || typeof d.mood !== 'string' || typeof d.focus !== 'string') return null
  return d
}

export function newWorkspace(config: WorkspaceConfig): Saved {
  const error = validateConfig(config)
  if (error) throw new Error(error)
  return { ...initial, ...config, trades: [], checks: [false,false,false,false], mood:'', focus:'', completed:[], sessionDate:localDate() }
}
