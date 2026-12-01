export type Observation = [string, number];
export const cents = (n: number) => Math.round(n * 100);
export const tradeDeltas = (points: Observation[]) => points.map((point, i) =>
  (cents(point[1]) - (i ? cents(points[i - 1][1]) : 0)) / 100);

export function statistics(trades: number[]) {
  let total = 0, peak = 0, drawdown = 0, gains = 0, losses = 0, wins = 0;
  for (const trade of trades) {
    const value = cents(trade);
    total += value; peak = Math.max(peak, total); drawdown = Math.max(drawdown, peak - total);
    if (value > 0) { gains += value; wins++; } else losses -= value;
  }
  return {total: total / 100, drawdown: drawdown / 100, count: trades.length,
    winRate: trades.length ? wins / trades.length * 100 : 0,
    profitFactor: losses ? gains / losses : null,
    average: trades.length ? total / trades.length / 100 : 0};
}

export function riskProfile(points: Observation[]) {
  const deltas = tradeDeltas(points), stats = statistics(deltas);
  let streak = 0, longestLosingStreak = 0;
  const years = new Map<string, {year: string; cents: number; trades: number}>();
  deltas.forEach((pnl, index) => {
    streak = pnl < 0 ? streak + 1 : 0; longestLosingStreak = Math.max(streak, longestLosingStreak);
    const year = points[index][0].split('/')[2], value = years.get(year) || {year, cents:0, trades:0};
    value.cents += cents(pnl); value.trades++; years.set(year, value);
  });
  const top10 = [...deltas].filter(pnl => pnl > 0).sort((a, b) => b - a).slice(0, 10).reduce((sum, pnl) => sum + cents(pnl), 0) / 100;
  return {longestLosingStreak, worstTrade:Math.min(0, ...deltas),
    top10Share: stats.total > 0 ? top10 / stats.total * 100 : null,
    years:[...years.values()].map(({year, cents, trades}) => ({year, pnl:cents / 100, trades}))};
}

function randomGenerator(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function quantile(sorted: number[], p: number) {
  const at = (sorted.length - 1) * p, lower = Math.floor(at);
  return sorted[lower] + (sorted[Math.ceil(at)] - sorted[lower]) * (at - lower);
}
export interface SimulationConfig {seed: number; runs: number; horizon: number; block: number; extraCost: number}
export interface SimulationResult {
  config: SimulationConfig;
  bands: {step: number; low: number; median: number; high: number}[];
  endpoints: number[]; drawdowns: number[]; lossShare: number; drawdown95: number;
}

/** Stationary bootstrap, circular blocks with geometric lengths. All arithmetic is in cents. */
export function simulate(trades: number[], config: SimulationConfig): SimulationResult {
  const {seed, runs, horizon, block, extraCost} = config;
  if (!trades.length || trades.some(t => !Number.isFinite(t)) ||
    !Number.isInteger(seed) || seed < 0 || seed > 4294967295 ||
    !Number.isInteger(runs) || runs < 10 || runs > 5000 ||
    !Number.isInteger(horizon) || horizon < 1 || horizon > 1000 ||
    !Number.isInteger(block) || block < 1 || block > trades.length ||
    !Number.isFinite(extraCost) || extraCost < 0 || extraCost > 1000) throw new Error('Invalid simulation inputs.');
  const random = randomGenerator(seed), samples = trades.map(cents), cost = cents(extraCost);
  const steps = Array.from({length: horizon + 1}, () => [] as number[]);
  const endpoints: number[] = [], drawdowns: number[] = [];
  for (let run = 0; run < runs; run++) {
    let index = Math.floor(random() * samples.length), total = 0, peak = 0, dd = 0;
    steps[0].push(0);
    for (let step = 1; step <= horizon; step++) {
      if (step > 1) index = random() < 1 / block ? Math.floor(random() * samples.length) : (index + 1) % samples.length;
      total += samples[index] - cost; peak = Math.max(peak, total); dd = Math.max(dd, peak - total);
      steps[step].push(total / 100);
    }
    endpoints.push(total / 100); drawdowns.push(dd / 100);
  }
  const bands = steps.map((values, step) => {
    values.sort((a, b) => a - b);
    return {step, low: quantile(values, .05), median: quantile(values, .5), high: quantile(values, .95)};
  });
  return {config, bands, endpoints, drawdowns, lossShare: endpoints.filter(n => n < 0).length / runs * 100,
    drawdown95: quantile([...drawdowns].sort((a, b) => a - b), .95)};
}

export interface ForwardTrade {exit_time: string; pnl_usd: number; commission_usd: number; strategy_version: string}
export const FORWARD_HEADERS = ['exit_time', 'pnl_usd', 'commission_usd', 'strategy_version'];
export function validateForward(rows: Record<string, string>[], cutoff: string, version: string, now = Date.now()): ForwardTrade[] {
  if (!version.trim()) throw new Error('Enter the frozen strategy version used for this paper log.');
  if (!rows.length || rows.length > 10000) throw new Error('Use between 1 and 10,000 closed paper trades.');
  const [month, day, year] = cutoff.split('/').map(Number);
  const after = Date.UTC(year, month - 1, day + 1);
  let previous = -Infinity;
  return rows.map((row, index) => {
    const fail = (message: string): never => { throw new Error(`Row ${index + 2}: ${message}`); };
    const time = row.exit_time?.trim() || '';
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(time)) fail('exit_time needs an ISO timestamp with a time zone.');
    const timestamp = Date.parse(time);
    if (!Number.isFinite(timestamp) || timestamp < after || timestamp > now) fail('Use valid timestamps after the historical window and no later than now.');
    const date = time.slice(0, 10), testDate = new Date(`${date}T00:00:00Z`);
    if (!Number.isFinite(testDate.getTime()) || testDate.toISOString().slice(0, 10) !== date) fail('The calendar date is invalid.');
    if (timestamp < previous) fail('Sort trades chronologically by exit_time.');
    previous = timestamp;
    const numeric = (key: string) => {
      const raw = row[key]?.trim();
      if (!raw || !/^-?\d+(?:\.\d{1,2})?$/.test(raw)) return fail(`${key} must be a dollar amount with at most two decimal places.`);
      const value = Number(raw);
      if (!Number.isFinite(value) || Math.abs(value) > 10000000) return fail(`${key} is outside the accepted range.`);
      return value;
    };
    const pnl = numeric('pnl_usd'), commission = numeric('commission_usd');
    if (commission < 0) fail('commission_usd cannot be negative.');
    if (row.strategy_version?.trim() !== version.trim()) fail('strategy_version must match the frozen version above.');
    return {exit_time: time, pnl_usd: pnl, commission_usd: commission, strategy_version: version.trim()};
  });
}
