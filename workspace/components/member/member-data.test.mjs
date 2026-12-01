import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, newWorkspace, parseSaved, validateConfig } from './member-data.ts'

const config = {name:'Test operator',accountName:'Practice',startingBalance:100000,lossFloor:97000,risk:200}
test('personal workspace never inherits demo trades or preparation',()=>{
  const personal=newWorkspace(config)
  assert.deepEqual(personal.trades,[])
  assert.deepEqual(personal.checks,[false,false,false,false])
  assert.equal(personal.startingBalance,100000)
  assert.equal(initial.trades.length,5)
})
test('migrates the previous demo state with explicit account defaults',()=>{
  const {startingBalance,lossFloor,accountName,sessionDate,...legacy}=initial
  const migrated=parseSaved(legacy)
  assert.equal(migrated?.startingBalance,50000)
  assert.equal(migrated?.lossFloor,47500)
})
test('rejects corrupted journal data and non-finite financial values',()=>{
  assert.equal(parseSaved({...initial,trades:[{...initial.trades[0],pnl:Infinity}]}),null)
  assert.equal(parseSaved({...initial,trades:[null]}),null)
  assert.equal(parseSaved({...initial,risk:0}),null)
  assert.equal(parseSaved({}),null)
  assert.equal(parseSaved({...initial,trades:[initial.trades[0],initial.trades[0]]}),null)
  assert.equal(parseSaved({...initial,checks:[true]}),null)
})
test('setup rejects inconsistent risk boundaries',()=>{
  assert.ok(validateConfig({...config,lossFloor:config.startingBalance}))
  assert.ok(validateConfig({...config,risk:4000}))
  assert.equal(validateConfig(config),null)
})
test('simulation may store a deliberately oversized risk scenario',()=>{
  assert.notEqual(parseSaved({...initial,risk:10000}),null)
})
