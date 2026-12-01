import { describe, expect, test } from 'vitest'
import { calculateRuleStates, distanceToLowerLimit, distanceToRange, distanceToUpperLimit } from '@/lib/oracle/calculators'

describe('deterministic calculators', () => {
  test('lower-limit distance is deterministic', () => {
    expect(distanceToLowerLimit(-1750, -2500, 'USD')).toEqual({ name: 'distance_to_lower_limit', calculator_version: '1.0.0', formula: 'current_value - lower_limit', inputs: { current_value: -1750, lower_limit: -2500, unit: 'USD' }, result: 750, unit: 'USD', state: 'within_limit' })
  })
  test('upper-limit breach is detected', () => {
    const r = distanceToUpperLimit(11, 10, 'contracts')
    expect(r.result).toBe(-1); expect(r.state).toBe('breached')
  })
  test('range is checked without model arithmetic', () => {
    const r = distanceToRange(5, 1, 10, 'ratio')
    expect(r.result).toEqual({ distance_to_lower: 4, distance_to_upper: 5 }); expect(r.state).toBe('within_range')
  })
  test('rule calculation requires approved account_field mapping', () => {
    const { calculations, limitations } = calculateRuleStates({ id: '00000000-0000-0000-0000-000000000001', daily_pnl: -1750, currency: 'USD' }, [
      { rule_key: 'daily_loss_floor', rule_name: 'Daily loss floor', rule_type: 'lower_limit', value_numeric: '-2500', unit: 'USD', locator: 'Daily loss', source_version_id: '00000000-0000-0000-0000-000000000002', rule_metadata: { account_field: 'daily_pnl' } },
      { rule_key: 'unknown_mapping', rule_name: 'Unknown', rule_type: 'upper_limit', value_numeric: '5', unit: 'count', locator: 'Unknown', source_version_id: '00000000-0000-0000-0000-000000000003', rule_metadata: {} },
    ])
    expect(calculations).toHaveLength(1); expect(calculations[0].result).toBe(750); expect(limitations).toHaveLength(1)
  })
})
