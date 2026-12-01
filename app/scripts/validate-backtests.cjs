const fs=require('fs'),path=require('path'),assert=require('assert/strict'),ts=require('typescript'),crypto=require('crypto');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'lib/backtest-data.ts'),'utf8');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText;
const mod={exports:{}};
new Function('require','module','exports',compiled)(p=>require(path.resolve(root,'lib',p)),mod,mod.exports);
const series=mod.exports.BACKTESTS.filter(s=>s.id!=='skoolrun');
const checks=[],close=(actual,expected,tolerance=.011)=>assert(Math.abs(actual-expected)<tolerance,`${actual} differs from ${expected}`);
for(const s of series){
 for(const basis of ['net','gross']){
  const v=s[basis];assert.equal(v.equity.length,s.trades);let peak=0,dd=0,last=-Infinity,previous=0,wins=0,gains=0,losses=0;
  for(const [date,value]of v.equity){
   const [m,d,y]=date.split('/').map(Number),time=Date.UTC(y,m-1,d),parsed=new Date(time);
   assert.equal(parsed.getUTCFullYear(),y);assert.equal(parsed.getUTCMonth(),m-1);assert.equal(parsed.getUTCDate(),d);
   assert(Number.isFinite(value));assert(time>=last);last=time;peak=Math.max(peak,value);dd=Math.max(dd,peak-value);
   const delta=Math.round(value*100)-previous;previous=Math.round(value*100);if(delta>0){wins++;gains+=delta}else losses-=delta;
  }
  close(v.equity.at(-1)[1],v.netProfit);close(dd,v.maxDrawdown);close(wins/s.trades*100,v.winRate,.00501);close(gains/losses,v.profitFactor,.00501);close(v.netProfit/s.trades,v.avgTrade,.00501);
  checks.push({strategy:s.name,basis,trades:s.trades,firstTrade:v.equity[0][0],lastTrade:v.equity.at(-1)[0],endingPnL:v.netProfit,maxClosedTradeDrawdown:Math.round(dd*100)/100,winRate:wins/s.trades*100,profitFactor:gains/losses,averageTrade:v.netProfit/s.trades,status:'passed'});
 }
 assert.deepEqual(s.net.equity.map(p=>p[0]),s.gross.equity.map(p=>p[0]));
 close(s.gross.netProfit-s.net.netProfit,s.net.commission);assert.equal(s.gross.commission,0);
}
const expectedHashes={'backtest-data.ts':'2e81423459e3e840afc0c52d184256dd90f2ac06c9f4a628808b8b9424d3e9b9','backtest-equity.json':'17c245a4d469ecc37173fbcdbf0da88fb030e24011ea037de6facb3ed3b02299'};
for(const [file,expected] of Object.entries(expectedHashes)) assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'lib',file))).digest('hex'),expected,`Source snapshot changed: ${file}. Audit the replacement and update the approved hash explicitly.`);
const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
const manifest={methodVersion:'stationary-bootstrap-v1',sourceHashes:expectedHashes,implementationSHA256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'lib/research-math.ts'))).digest('hex'),lockfileSHA256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'package-lock.json'))).digest('hex'),libraries:Object.fromEntries(['d3-scale','d3-shape','papaparse'].map(name=>[name,pkg.dependencies[name]]))};
fs.writeFileSync(path.join(root,'lib/research-manifest.json'),JSON.stringify(manifest,null,2));
fs.mkdirSync(path.join(root,'public/data'),{recursive:true});
fs.writeFileSync(path.join(root,'public/data/backtests.json'),JSON.stringify(series));
let csv='strategy,basis,trade_index,exit_date,cumulative_pnl_usd,trade_pnl_usd\n';
for(const s of series)for(const basis of ['net','gross'])s[basis].equity.forEach(([date,value],i)=>{const previous=i?s[basis].equity[i-1][1]:0;csv+=`${s.name},${basis},${i+1},${date},${value},${((Math.round(value*100)-Math.round(previous*100))/100).toFixed(2)}\n`});
fs.writeFileSync(path.join(root,'public/data/backtest-observations.csv'),csv);
const hashes=Object.fromEntries(['backtest-data.ts','backtest-equity.json'].map(file=>[file,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'lib',file))).digest('hex')]));
fs.writeFileSync(path.join(root,'public/data/backtest-provenance.json'),JSON.stringify({source:'User-supplied TradeXremixmid/lib/backtest-data.ts and backtest-equity.json',checkedAt:'2026-09-07',hashes,checks,commissionReconciliation:'All four paired net/gross totals reconcile; all paired exit dates match.',limits:['Internal consistency only. Original platform exports not independently verified.','Slippage, initial capital, sizing and fill settings not supplied.','Closed-trade drawdown from a zero origin, not intratrade drawdown.','Sharpe and profit-per-month are source-reported; calculation conventions not supplied.','Founder Pro installed version mapping not confirmed.','Skool Run excluded from this ORB/PIVOTS presentation.','Hypothetical results are not live results or predictions.']},null,2));
console.log(`${checks.length} series passed: counts, dates, ending P&L, closed-trade drawdown, win rate, profit factor, average trade and paired commissions.`);
