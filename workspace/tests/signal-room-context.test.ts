import { describe, expect, it } from 'vitest'
import { applyWorkspaceRisk, mandateTicker, readEvidence } from '../lib/signal-room/context'
import { demoSnapshot, initialScenario, riskMath, type Receipt } from '../lib/signal-room/model'
const snapshot = demoSnapshot()
const receipt: Receipt = { id: 'review-1', title: 'Scenario', snapshot, scenario: initialScenario(snapshot), notes: 'Observe the invalidation.', createdAt: '2026-09-23T00:00:00Z' }

describe('workspace risk handoff', () => {
  it('carries the actual recorded limits without changing price geometry or costs', () => {
    const updated = applyWorkspaceRisk(receipt.scenario, { budget: 123, lossBuffer: 90, demo: false })
    expect(updated).toEqual({ ...receipt.scenario, budget: 123, lossBuffer: 90 })
    expect(riskMath(updated).risk).toBeLessThanOrEqual(90)
  })
  it('a breached loss floor provides zero sizing capacity', () => {
    const updated = applyWorkspaceRisk(receipt.scenario, { budget: 1000, lossBuffer: -40, demo: false })
    expect(updated.lossBuffer).toBe(0)
    expect(riskMath(updated).units).toBe(0)
  })
  it('rejects missing or invalid recorded limits', () => {
    for (const context of [{budget:NaN,lossBuffer:90,demo:false},{budget:0,lossBuffer:90,demo:true},{budget:100,lossBuffer:Infinity,demo:false}]) expect(() => applyWorkspaceRisk(receipt.scenario, context)).toThrow()
  })
})
describe('chart evidence handoff', () => {
  it('preserves source, timestamps, scenario and observations through browser storage', () => {
    expect(readEvidence(JSON.stringify([receipt]))).toEqual([receipt])
  })
  it('rejects corrupt candles and nonnumeric scenario fields independently', () => {
    expect(readEvidence(JSON.stringify([{...receipt,scenario:{...receipt.scenario,entry:'100'}}, {...receipt,snapshot:{...snapshot,bars:[{...snapshot.bars[0],high:0},...snapshot.bars.slice(1)]}}, receipt]))).toEqual([receipt])
  })
  it('rejects malformed and oversized local storage without crashing the workspace', () => {
    for (const raw of ['{broken', '{}', 'x'.repeat(4_000_001), null]) expect(readEvidence(raw)).toEqual([])
  })
  it('copies only supported desktop equity symbols into the mandate', () => {
    expect(mandateTicker({...receipt,snapshot:{...snapshot,source:'desktop',symbol:'NASDAQ:AAPL'}})).toBe('AAPL')
    expect(mandateTicker({...receipt,snapshot:{...snapshot,source:'desktop',symbol:'NYSE:BRK.B'}})).toBe('BRK.B')
  })
  it('keeps demo, imported, futures, forex and crypto symbols review-only', () => {
    for (const source of ['demo','import'] as const) expect(mandateTicker({...receipt,snapshot:{...snapshot,source,symbol:'NASDAQ:AAPL'}})).toBeNull()
    for (const symbol of ['CME_MINI:NQ1!','BINANCE:BTCUSDT','FX:EURUSD','AAPL','NASDAQ:AAPL,MSFT']) expect(mandateTicker({...receipt,snapshot:{...snapshot,source:'desktop',symbol}})).toBeNull()
  })
})
