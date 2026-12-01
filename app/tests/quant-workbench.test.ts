import {describe,it,expect} from 'vitest'
import {StrategySchema,BundleSchema,parseCSV,DEFAULT_SPEC} from '../packages/quant-workbench/schema'
import {isLocalRequest,quantGateway} from '../packages/quant-workbench/server'
describe('portable quant contract',()=>{
 it('rejects reversed windows, unbounded risk, code payloads and non-finite numbers',()=>{
  for(const override of [{fast:40,slow:20},{allocation_pct:500},{capital:NaN},{code:'print(1)'}])expect(StrategySchema.safeParse({...DEFAULT_SPEC,...override}).success).toBe(false)
 })
 it('roundtrips between brands without losing unsupported instructions',()=>{
  const bundle=BundleSchema.parse({format:'quantx.strategy',version:1,spec:DEFAULT_SPEC,prompt:'SMA with trailing stop',exported_at:'2026-09-17',source:'quantx',assumptions:['Daily bars'],unsupported:['Trailing stop']})
  expect(BundleSchema.parse(JSON.parse(JSON.stringify(bundle))).unsupported).toEqual(['Trailing stop'])
 })
 it('rejects duplicate dates and inconsistent OHLC prices',()=>{
  const header='date,open,high,low,close,volume\n'
  expect(()=>parseCSV(header+Array.from({length:100},()=>`2024-01-01,10,11,9,10,100`).join('\n'))).toThrow()
  expect(()=>parseCSV(header+Array.from({length:100},(_,i)=>`${new Date(Date.UTC(2024,0,i+1)).toISOString().slice(0,10)},10,8,9,10,100`).join('\n'))).toThrow()
 })
 it('preserves valid daily data',()=>{
  const csv='date,open,high,low,close,volume\n'+Array.from({length:100},(_,i)=>`${new Date(Date.UTC(2024,0,i+1)).toISOString().slice(0,10)},10,11,9,10,100`).join('\n')
  expect(parseCSV(csv)).toHaveLength(100)
 })
 it('rejects cross-origin execution even on a local server',async()=>{
  const r=await quantGateway(new Request('http://127.0.0.1:3200/api/quant',{method:'POST',headers:{host:'127.0.0.1:3200',origin:'https://external.example'},body:'{}'}),null)
  expect(r.status).toBe(403)
 })
 it('does not treat a remote Host as local',()=>{
  expect(isLocalRequest(new Request('https://example.com/api/quant',{headers:{host:'example.com'}}))).toBe(false)
 })
})
