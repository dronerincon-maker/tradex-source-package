import { describe, expect, it } from 'vitest'
import { financePrompt, researchReceipt } from '../lib/signal-room/perplexity'

const input = { symbol: 'CME_MINI:NQ1!', retrievedAt: '2026-09-22T05:00:00Z', sourceTime: '', threadUrl: 'https://www.perplexity.ai/search/example', notes: 'DEMO fixture. Primary source: https://www.federalreserve.gov/' }

describe('Perplexity research handoff', () => {
  it('keeps demo data, instrument substitutions, and trading outside research', () => {
    const prompt = financePrompt(input.symbol, input.retrievedAt)
    expect(prompt).toContain(input.symbol)
    expect(prompt).toContain('Do not silently substitute')
    expect(prompt).toContain('DEMO chart as fictional')
    expect(prompt).toContain('Do not place trades')
  })
  it('preserves provenance without inventing source time or verification', () => {
    const receipt = researchReceipt(input)
    expect(receipt).toContain('Source data as of: unknown')
    expect(receipt).toContain(input.retrievedAt)
    expect(receipt).toContain('not independently verified')
    expect(receipt).toContain(input.notes)
  })
  it.each(['javascript:alert(1)', 'https://perplexity.ai.evil.test/a', 'http://perplexity.ai/a', 'https://user:password@perplexity.ai/a'])('rejects an unsafe source URL %s', threadUrl => {
    expect(() => researchReceipt({ ...input, threadUrl })).toThrow()
  })
  it('requires findings and a valid receipt timestamp', () => {
    expect(() => researchReceipt({ ...input, notes: ' ' })).toThrow()
    expect(() => researchReceipt({ ...input, retrievedAt: 'not-a-date' })).toThrow()
  })
})
