export type Bar = { time:number; open:number; high:number; low:number; close:number; volume:number }
export type Source = 'demo'|'desktop'|'import'
export type Snapshot = {version:1;source:Source;symbol:string;resolution:string;capturedAt:string;bars:Bar[];studies:unknown;description:string}
export type Scenario = {side:'long'|'short';entry:number;stop:number;target:number;budget:number;pointValue:number;cost:number;lossBuffer:number}
export type Receipt = {id:string;title:string;snapshot:Snapshot;scenario:Scenario;notes:string;createdAt:string}
export type ToolProperty = {type?:string;description?:string;enum?:unknown[];default?:unknown;items?:ToolProperty}
export type Tool = {name:string;description:string;mutating:boolean;inputSchema:{type?:string;properties?:Record<string,ToolProperty>;required?:string[]}}
export const FORMATS = new Intl.NumberFormat('en-US',{maximumFractionDigits:2})
export const num = (n:number)=>Number.isFinite(n)?FORMATS.format(n):'—'
export const money = (n:number)=>Number.isFinite(n)?new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(n):'—'
export const INSTRUMENTS = [
 {symbol:'CME_MINI:NQ1!',name:'Nasdaq futures',short:'NQ',base:22400,scale:18,point:20,color:'#aaa0ec'},
 {symbol:'CME_MINI:ES1!',name:'S&P 500 futures',short:'ES',base:6245,scale:4.5,point:50,color:'#8aa8b4'},
 {symbol:'COMEX:GC1!',name:'Gold futures',short:'GC',base:3420,scale:3,point:100,color:'#bfaa7d'},
 {symbol:'BINANCE:BTCUSDT',name:'Bitcoin / Tether',short:'BTC',base:108200,scale:95,point:1,color:'#c59286'},
] as const
export function demoSnapshot(index=0):Snapshot{
 const item=INSTRUMENTS[index%INSTRUMENTS.length];let price:number=item.base;const bars:Bar[]=[];let seed=217+index;
 const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
 for(let i=0;i<120;i++){
  const drift=i<26?-.32:i<51?.14:i<64?-.76:i<89?1.05:.15;
  const open=price, close=open+(drift+(random()-.5)*1.7)*item.scale;
  const high=Math.max(open,close)+(random()*.72+.12)*item.scale,low=Math.min(open,close)-(random()*.7+.12)*item.scale;
  bars.push({time:1789723800+i*300,open,high,low,close,volume:Math.floor(500+random()*2500+(i>62&&i<86?2500:0))});price=close;
 }
 return{version:1,source:'demo',symbol:item.symbol,resolution:'5',description:item.name,capturedAt:'2026-09-18T19:30:00.000Z',bars,studies:null};
}
export function analyze(bars:Bar[]){
 if(bars.length<2)return{atr:0,ema:0,rsi:50,change:0,range:0,high:0,low:0,vwap:0,trend:'Insufficient bars',volumeRatio:0};
 let ema=bars[0].close;const ranges:number[]=[],gains:number[]=[],losses:number[]=[];
 bars.forEach((b,i)=>{ema=b.close*2/21+ema*(1-2/21);if(i){ranges.push(Math.max(b.high-b.low,Math.abs(b.high-bars[i-1].close),Math.abs(b.low-bars[i-1].close)));const d=b.close-bars[i-1].close;gains.push(Math.max(0,d));losses.push(Math.max(0,-d));}});
 const mean=(v:number[])=>v.reduce((a,b)=>a+b,0)/Math.max(1,v.length);
 const gain=mean(gains.slice(-14)),loss=mean(losses.slice(-14));
 const totalVolume=bars.reduce((a,b)=>a+b.volume,0);const last=bars[bars.length-1];
 const high=Math.max(...bars.map(b=>b.high)),low=Math.min(...bars.map(b=>b.low));
 return{atr:mean(ranges.slice(-14)),ema,rsi:loss===0?(gain===0?50:100):100-100/(1+gain/loss),change:(last.close-bars[0].open)/bars[0].open*100,range:high-low,high,low,vwap:totalVolume?bars.reduce((a,b)=>a+((b.high+b.low+b.close)/3)*b.volume,0)/totalVolume:last.close,trend:last.close>ema?'Above 20-bar EMA':'Below 20-bar EMA',volumeRatio:mean(bars.slice(-5).map(b=>b.volume))/Math.max(1,mean(bars.slice(-25,-5).map(b=>b.volume)))};
}
export function riskMath(s:Scenario){
 const values=[s.entry,s.stop,s.target,s.budget,s.pointValue,s.cost,s.lossBuffer];
 const valid=values.every(Number.isFinite)&&s.entry>0&&s.stop>0&&s.target>0&&s.budget>0&&s.pointValue>0&&s.cost>=0&&s.lossBuffer>=0&&(s.side==='long'?s.stop<s.entry&&s.target>s.entry:s.stop>s.entry&&s.target<s.entry);
 const distance=Math.abs(s.entry-s.stop),unitRisk=distance*s.pointValue+s.cost;
 const units=valid?Math.max(0,Math.floor(Math.min(s.budget,s.lossBuffer)/unitRisk)):0;
 const risk=units*unitRisk,reward=units*(Math.abs(s.target-s.entry)*s.pointValue-s.cost);
 return{valid,distance,unitRisk,units,risk,reward,rr:unitRisk>0?(Math.abs(s.target-s.entry)*s.pointValue-s.cost)/unitRisk:0,remaining:s.lossBuffer-risk,losses:unitRisk&&units?Math.floor(s.lossBuffer/risk):0};
}
export function initialScenario(snapshot:Snapshot):Scenario{
 const a=analyze(snapshot.bars),entry=snapshot.bars.at(-1)?.close||1;const stop=entry-Math.max(a.atr*1.8,entry*.002);
 const point=INSTRUMENTS.find(i=>i.symbol===snapshot.symbol)?.point??1;
 return{side:'long',entry:Number(entry.toFixed(2)),stop:Number(stop.toFixed(2)),target:Number((entry+(entry-stop)*2.5).toFixed(2)),budget:1500,pointValue:point,cost:5,lossBuffer:2000};
}
export function validateSnapshot(value:unknown):Snapshot{
 const x=value as Snapshot;
 if(!x||x.version!==1||!['demo','desktop','import'].includes(x.source)||typeof x.symbol!=='string'||x.symbol.length>100||typeof x.resolution!=='string'||typeof x.capturedAt!=='string'||!Number.isFinite(Date.parse(x.capturedAt))||!Array.isArray(x.bars)||x.bars.length<2||x.bars.length>500)throw new Error('Choose a Signal Room snapshot with 2–500 valid bars.');
 let previous=0;
 const bars=x.bars.map(b=>{if(!b||![b.time,b.open,b.high,b.low,b.close,b.volume].every(Number.isFinite)||b.time<=previous||b.time<=0||Math.min(b.open,b.high,b.low,b.close)<=0||b.volume<0||b.high<Math.max(b.open,b.close,b.low)||b.low>Math.min(b.open,b.close))throw new Error('Snapshot contains invalid prices, volume, or unsorted timestamps.');previous=b.time;return{time:b.time,open:b.open,high:b.high,low:b.low,close:b.close,volume:b.volume};});
 return{version:1,source:x.source,symbol:x.symbol,resolution:x.resolution,capturedAt:x.capturedAt,bars,studies:x.studies??null,description:typeof x.description==='string'?x.description.slice(0,200):x.symbol};
}
export function normalizeDesktop(raw:Record<string,unknown>):Snapshot{
 const quote=raw.quote as Record<string,unknown>,health=raw.health as Record<string,unknown>,data=raw.bars as {bars?:Bar[]};
 return validateSnapshot({version:1,source:'desktop',symbol:quote?.symbol||health?.chart_symbol,resolution:health?.chart_resolution,capturedAt:raw.capturedAt,bars:data?.bars,studies:raw.studies,description:quote?.description||quote?.symbol});
}
export const BASE='http://127.0.0.1:8787';
export async function companion(path:string,token:string,body?:unknown){
 const controller=new AbortController(),id=setTimeout(()=>controller.abort(),90000);
 try{const response=await fetch(BASE+path,{method:body===undefined?'GET':'POST',headers:{Authorization:`Bearer ${token}`,...(body!==undefined?{'Content-Type':'application/json'}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:controller.signal});const data=await response.json();if(!response.ok)throw new Error(data.error||`Companion returned ${response.status}.`);return data;}
 catch(e){if(e instanceof TypeError)throw new Error('Cannot reach your desktop. Start the companion, allow local-network access if your browser asks, then reconnect.');throw e;}finally{clearTimeout(id);}
}
export function download(name:string,value:unknown){const a=document.createElement('a');const url=URL.createObjectURL(new Blob([typeof value==='string'?value:JSON.stringify(value,null,2)],{type:typeof value==='string'?'text/plain':'application/json'}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function brief(snapshot:Snapshot,scenario:Scenario,notes=''){
 const a=analyze(snapshot.bars),r=riskMath(scenario),last=snapshot.bars.at(-1)!;
 return `# ${snapshot.symbol} · decision brief\n\nSource: ${snapshot.source.toUpperCase()}${snapshot.source==='demo'?' — fictional data':''}\nCaptured: ${snapshot.capturedAt}\nLast bar: ${new Date(last.time*1000).toISOString()}\nResolution: ${snapshot.resolution}\nWindow: ${snapshot.bars.length} bars\n\n## Observations\nLast close: ${num(last.close)}\n${a.trend}\n20-bar EMA: ${num(a.ema)}\n14-bar mean true range: ${num(a.atr)}\n14-bar simple RSI: ${num(a.rsi)}\nWindow VWAP: ${num(a.vwap)}\n\n## Hypothetical scenario\n${scenario.side} · Entry ${num(scenario.entry)} · Invalidation ${num(scenario.stop)} · Target ${num(scenario.target)}\n${r.valid?`Whole units: ${r.units}; modeled risk ${money(r.risk)}; modeled reward ${money(r.reward)}; ${num(r.rr)} R after modeled costs.`:'Invalid geometry: fix entry/stop/target before using sizing.'}\nPoint value: ${scenario.pointValue}; round-trip cost per unit: ${scenario.cost}.\n\n## Operator notes\n${notes||'No notes recorded.'}\n\nResearch only. No orders placed. Quotes may be delayed. Sizing uses entered static limits, not verified firm rules; gaps, changing margin and trailing drawdown are not modeled. This is not a backtest or a performance claim.`;
}
