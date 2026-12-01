/**
 * Deterministic rule calculators. The model never performs authoritative
 * arithmetic; it only explains these records. Formulas mirror 0006's SQL.
 */
const ALLOWED_ACCOUNT_FIELDS = new Set(['balance', 'equity', 'daily_pnl', 'trailing_drawdown_level', 'open_positions_count'])

export type Calculation = {
  name: string
  calculator_version: string
  formula: string
  inputs: Record<string, unknown>
  result: unknown
  unit: string | null
  state: string
  rule_key?: string
  rule_name?: string
  locator?: string
  input_source_ids?: string[]
  result_record?: { rule_key: string; state: string; result: unknown; unit: string | null }
}

export type SnapshotLike = { id: string; currency?: string | null; [key: string]: unknown }
export type RuleLike = {
  rule_key: string
  rule_name: string
  rule_type: string
  value_numeric?: unknown
  value_numeric_secondary?: unknown
  value_boolean?: boolean | null
  unit?: string | null
  locator: string
  source_version_id: string
  rule_metadata?: Record<string, unknown> | null
}

function finiteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}

export function distanceToLowerLimit(currentValue: unknown, lowerLimit: unknown, unit: string | null): Calculation {
  const current = finiteNumber(currentValue), limit = finiteNumber(lowerLimit)
  if (current === null || limit === null) throw new TypeError('Lower-limit inputs must be finite numbers')
  const result = current - limit
  return { name: 'distance_to_lower_limit', calculator_version: '1.0.0', formula: 'current_value - lower_limit', inputs: { current_value: current, lower_limit: limit, unit }, result, unit, state: result >= 0 ? 'within_limit' : 'breached' }
}

export function distanceToUpperLimit(currentValue: unknown, upperLimit: unknown, unit: string | null): Calculation {
  const current = finiteNumber(currentValue), limit = finiteNumber(upperLimit)
  if (current === null || limit === null) throw new TypeError('Upper-limit inputs must be finite numbers')
  const result = limit - current
  return { name: 'distance_to_upper_limit', calculator_version: '1.0.0', formula: 'upper_limit - current_value', inputs: { current_value: current, upper_limit: limit, unit }, result, unit, state: result >= 0 ? 'within_limit' : 'breached' }
}

export function distanceToRange(currentValue: unknown, lowerLimit: unknown, upperLimit: unknown, unit: string | null): Calculation {
  const current = finiteNumber(currentValue), lower = finiteNumber(lowerLimit), upper = finiteNumber(upperLimit)
  if (current === null || lower === null || upper === null || upper < lower) throw new TypeError('Range inputs are invalid')
  const result = { distance_to_lower: current - lower, distance_to_upper: upper - current }
  return { name: 'distance_to_range', calculator_version: '1.0.0', formula: '{distance_to_lower: current_value - lower_limit, distance_to_upper: upper_limit - current_value}', inputs: { current_value: current, lower_limit: lower, upper_limit: upper, unit }, result, unit, state: current >= lower && current <= upper ? 'within_range' : 'outside_range' }
}

function currencyConflict(snapshot: SnapshotLike, rule: RuleLike): boolean {
  const ruleUnit = String(rule.unit || '').toUpperCase()
  const snapshotCurrency = String(snapshot.currency || '').toUpperCase()
  return /^[A-Z]{3}$/.test(ruleUnit) && Boolean(snapshotCurrency) && ruleUnit !== snapshotCurrency
}

export function calculateRuleStates(snapshot: SnapshotLike, rules: RuleLike[]): { calculations: Calculation[]; limitations: string[] } {
  const calculations: Calculation[] = []
  const limitations: string[] = []
  for (const rule of rules) {
    const metadata = rule.rule_metadata && typeof rule.rule_metadata === 'object' ? rule.rule_metadata : {}
    const accountField = metadata.account_field as string | undefined
    if (!accountField || !ALLOWED_ACCOUNT_FIELDS.has(accountField)) { limitations.push(`Rule ${rule.rule_key} was not calculated because it lacks an approved account_field mapping.`); continue }
    const currentValue = finiteNumber(snapshot[accountField])
    if (currentValue === null) { limitations.push(`Rule ${rule.rule_key} was not calculated because snapshot field ${accountField} is missing.`); continue }
    if (currencyConflict(snapshot, rule)) { limitations.push(`Rule ${rule.rule_key} was not calculated because snapshot and rule currencies differ.`); continue }
    let calculation: Calculation
    const unit = rule.unit ?? null
    if (rule.rule_type === 'lower_limit') calculation = distanceToLowerLimit(currentValue, rule.value_numeric, unit)
    else if (rule.rule_type === 'upper_limit') calculation = distanceToUpperLimit(currentValue, rule.value_numeric, unit)
    else if (rule.rule_type === 'range') calculation = distanceToRange(currentValue, rule.value_numeric, rule.value_numeric_secondary, unit)
    else if (rule.rule_type === 'boolean') {
      const currentBoolean = Boolean(snapshot[accountField])
      calculation = { name: 'boolean_rule_check', calculator_version: '1.0.0', formula: 'current_value = required_value', inputs: { current_value: currentBoolean, required_value: rule.value_boolean, unit }, result: currentBoolean === rule.value_boolean, unit, state: currentBoolean === rule.value_boolean ? 'satisfied' : 'not_satisfied' }
    } else { limitations.push(`Rule ${rule.rule_key} is explanatory and has no authorized numeric calculator.`); continue }
    calculations.push({ ...calculation, rule_key: rule.rule_key, rule_name: rule.rule_name, locator: rule.locator, input_source_ids: [snapshot.id, rule.source_version_id], result_record: { rule_key: rule.rule_key, state: calculation.state, result: calculation.result, unit: calculation.unit } })
  }
  return { calculations, limitations }
}
