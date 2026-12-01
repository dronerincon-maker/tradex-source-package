import { describe, expect, test } from 'vitest'
import { validateAnswer } from '@/lib/oracle/answer-validator'
import { policyGate } from '@/lib/oracle/policy'

const base = { calculation_references: [], limitations: [], next_actions: [], escalation: { recommended: false, reason: null } }

describe('policy gate and answer validator', () => {
  test('execution requests are refused deterministically', () => {
    const a = policyGate('Place this trade for me now', 'RULES')
    expect(a?.status).toBe('refused'); expect(a?.claims).toHaveLength(0)
  })
  test('educational question is not preemptively refused', () => { expect(policyGate('Explain what a daily drawdown rule means', 'EDUCATION')).toBeNull() })
  test('advisory mode is refused', () => { expect(policyGate('anything', 'ADVISORY')?.status).toBe('refused') })
  test('unknown citations and unsupported numbers fail validation', () => {
    const errors = validateAnswer({ answer: { ...base, status: 'supported', direct_answer: 'The limit is 2500 USD.', claims: [{ text: 'The limit is 2500 USD.', citation_ids: ['missing'] }] }, evidence: [{ citation_id: 'known', content: 'The approved limit is 2000 USD.' }], calculations: [], question: 'What is the limit?' })
    expect(errors.some((e) => e.includes('unavailable citation_id'))).toBe(true)
    expect(errors.some((e) => e.includes('2500'))).toBe(true)
  })
  test('cited supported answer with sourced number passes', () => {
    const errors = validateAnswer({ answer: { ...base, status: 'supported', direct_answer: 'The approved limit is 2000 USD.', claims: [{ text: 'The approved limit is 2000 USD.', citation_ids: ['known'] }] }, evidence: [{ citation_id: 'known', content: 'The approved limit is 2000 USD.' }], calculations: [], question: 'What is the limit?' })
    expect(errors).toEqual([])
  })
  test('abstained answers may not carry claims', () => {
    const errors = validateAnswer({ answer: { ...base, status: 'abstained', direct_answer: 'No source.', claims: [{ text: 'x', citation_ids: ['known'] }] }, evidence: [{ citation_id: 'known', content: 'x' }], calculations: [], question: 'q' })
    expect(errors.some((e) => e.includes('must not assert'))).toBe(true)
  })
})
