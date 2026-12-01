import test from 'node:test'
import assert from 'node:assert/strict'
import { allowLocalRequest, validateRun } from './contracts.ts'

const valid = { tickers: 'aapl, MSFT, aapl', date: '2025-01-31', start: '2025-01-02', mode: 'backtest', model: 'claude-sonnet-5', analysts: ['graham', 'pead'], capital: 50000, position: 10, exposure: 50 }
test('normalizes ticker lists without accepting command text or excessive workloads', () => {
  assert.equal(validateRun(valid).tickers, 'AAPL,MSFT')
  for (const tickers of ['AAPL; echo test', '../keys', 'A,B,C,D,E,F', '']) assert.throws(() => validateRun({ ...valid, tickers }))
})
test('rejects invalid calendar dates, future dates, long backtests, and non-finite capital', () => {
  for (const date of ['2025-02-30', '9999-01-01', 'yesterday']) assert.throws(() => validateRun({ ...valid, date }))
  assert.throws(() => validateRun({ ...valid, start: '2024-01-01' }))
  assert.throws(() => validateRun({ ...valid, capital: Infinity }))
  assert.throws(() => validateRun({ ...valid, capital: '50000' }))
  assert.throws(() => validateRun({ ...valid, position: 25, exposure: 10 }))
})
test('requires recognized and nonduplicated research models', () => {
  for (const analysts of [[], ['graham', 'graham'], ['unknown']]) assert.throws(() => validateRun({ ...valid, analysts }))
  assert.throws(() => validateRun({ ...valid, model: 'model; echo nope' }))
})
test('local gate allows Next hostname normalization without admitting external origins', () => {
  const url = 'http://localhost:3001/api/hedge-fund'
  assert.equal(allowLocalRequest(url, '127.0.0.1:3001', null, 'GET', true), true)
  assert.equal(allowLocalRequest(url, '127.0.0.1:3001', 'http://127.0.0.1:3001', 'POST', true), true)
  for (const origin of [null, 'https://evil.example', 'http://127.0.0.1:9999', 'http://localhost:3001']) assert.equal(allowLocalRequest(url, '127.0.0.1:3001', origin, 'POST', true), false)
  assert.equal(allowLocalRequest(url, 'attacker.example:3001', null, 'GET', true), false)
  assert.equal(allowLocalRequest(url, '127.0.0.1:3001', null, 'GET', false), false)
  assert.equal(allowLocalRequest('http://attacker.example:3001', '127.0.0.1:3001', null, 'GET', true), false)
})
