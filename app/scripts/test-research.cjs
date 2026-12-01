const fs=require('fs'),path=require('path'),assert=require('assert/strict'),ts=require('typescript');
const source=fs.readFileSync(path.join(__dirname,'../lib/research-math.ts'),'utf8');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const mod={exports:{}};new Function('module','exports',compiled)(mod,mod.exports);
const {simulate,statistics,tradeDeltas,validateForward,riskProfile}=mod.exports;
const config={runs:1000,horizon:100,block:5,seed:42026,extraCost:0};
assert.deepEqual(tradeDeltas([['a',1.23],['b',-.1],['c',1]]),[1.23,-1.33,1.1]);
assert.deepEqual(statistics([-100,50,150,-25]),{total:75,drawdown:100,count:4,winRate:50,profitFactor:1.6,average:18.75});
const trades=[-10,12,-5,20,8,-4,12],a=simulate(trades,config),b=simulate(trades,config);
assert.deepEqual(a,b,'Same seed must reproduce the whole experiment');
assert.notDeepEqual(a,simulate(trades,{...config,seed:42027}));
assert.equal(a.endpoints.length,1000);assert.equal(a.bands.length,101);
for(const band of a.bands){assert(band.low<=band.median&&band.median<=band.high);assert(band.low>=-10*band.step);assert(band.high<=20*band.step)}
const cost=simulate(trades,{...config,extraCost:2});
for(let i=0;i<a.endpoints.length;i++){assert(Math.abs(a.endpoints[i]-cost.endpoints[i]-200)<.001);assert(cost.drawdowns[i]>=a.drawdowns[i])}
const certain=simulate([3,3],{...config,horizon:10,block:1});
assert(certain.endpoints.every(v=>v===30));assert(certain.drawdowns.every(v=>v===0));
assert.equal(simulate([-2,-2],{...config,horizon:10,block:1}).drawdown95,20);
for(const bad of [{seed:NaN},{seed:-1},{runs:0},{horizon:0},{block:0},{extraCost:-2}]) assert.throws(()=>simulate(trades,{...config,...bad}));
const row={exit_time:'2026-07-01T10:00:00Z',pnl_usd:'120.00',commission_usd:'4.50',strategy_version:'frozen-v1'};
assert.equal(validateForward([row],'06/30/2026','frozen-v1',Date.UTC(2026,8,7))[0].pnl_usd,120);
for(const bad of [{exit_time:'2026-06-01T10:00:00Z'},{exit_time:'2027-01-01T10:00:00Z'},{exit_time:'2026-07-01'},{exit_time:'2026-02-30T10:00:00Z'},{pnl_usd:'NaN'},{pnl_usd:''},{pnl_usd:'1.001'},{commission_usd:'-2'},{strategy_version:'other'}]) assert.throws(()=>validateForward([{...row,...bad}],'06/30/2026','frozen-v1',Date.UTC(2026,8,7)));
assert.throws(()=>validateForward([row,{...row,exit_time:'2026-07-01T09:00:00Z'}],'06/30/2026','frozen-v1',Date.UTC(2026,8,7)));
console.log('Research tests passed: arithmetic, zero-origin drawdown, reproducibility, ordered quantiles, bounds, cost sensitivity, input guards and prospective CSV validation.');

const profile=riskProfile([['12/30/2025',100],['12/31/2025',80],['01/01/2026',50],['01/02/2026',50],['01/03/2026',90]]);
assert.equal(profile.longestLosingStreak,2);assert.equal(profile.worstTrade,-30);
assert(Math.abs(profile.top10Share-140/90*100)<.00001);
assert.deepEqual(profile.years,[{year:'2025',pnl:80,trades:2},{year:'2026',pnl:10,trades:3}]);
console.log('Risk profile tests passed: cross-year reconciliation, breakeven streak reset, worst trade and concentration.');

for(const series of JSON.parse(fs.readFileSync(path.join(__dirname,'../public/data/backtests.json'),'utf8'))) for(const basis of ['net','gross']) {
 const risk=riskProfile(series[basis].equity);
 assert.equal(risk.years.reduce((total,row)=>total+row.trades,0),series.trades);
 assert.equal(risk.years.reduce((total,row)=>total+Math.round(row.pnl*100),0),Math.round(series[basis].netProfit*100));
}
console.log('All eight annual tables reconcile to full source trade counts and dollar totals.');

const viewSource=fs.readFileSync(path.join(__dirname,'../lib/research-view.ts'),'utf8');
const viewCompiled=ts.transpileModule(viewSource,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const viewModule={exports:{}};new Function('module','exports',viewCompiled)(viewModule,viewModule.exports);
const {readResearchView,researchViewUrl,defaultResearchView,researchModes}=viewModule.exports;
assert.deepEqual(readResearchView('?series=bad&basis=bad&research=bad'),defaultResearchView);
for(const mode of researchModes)for(const selected of ['orb41','orb31','pivots','quantpivot'])for(const basis of ['net','gross']){
  const view={selected,basis,mode};
  const shared=new URL(researchViewUrl('https://example.com/?theme=light&email=private%40example.com&revision=test#membership',view,true));
  assert.deepEqual(readResearchView(shared.search),view);
  assert.equal(shared.hash,'#backtests');assert.equal(shared.searchParams.get('theme'),'light');
  assert.equal(shared.searchParams.has('email'),false);assert.equal(shared.searchParams.has('revision'),false);
  const internal=new URL(researchViewUrl('https://example.com/?theme=dark&revision=test#membership',view));
  assert.equal(internal.hash,'#membership');assert.equal(internal.searchParams.get('revision'),'test');
}
console.log('Research view tests passed: all 32 selections round-trip, invalid values fall back, shared links exclude unrelated parameters.');
