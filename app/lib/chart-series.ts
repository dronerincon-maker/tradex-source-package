/** Chart calculations use only the supplied observations, never generated data. */
export type EquityObservation = {time:number; value:number; beforeFees?:number};
export type DrawdownObservation = EquityObservation & {drawdown:number; peak:number; trade:number};

export function withDrawdown(points:EquityObservation[]):DrawdownObservation[] {
  let peak=0;
  return points.map((point,trade)=>{
    peak=Math.max(peak,point.value);
    return {...point,trade,peak,drawdown:point.value-peak};
  });
}

/** Slice after drawdown calculation so the window retains earlier high-water marks. */
export function calendarWindow<T extends {time:number}>(points:T[],years:number|null):T[] {
  if(!points.length||years===null)return points;
  const end=new Date(points.at(-1)!.time);
  const year=end.getUTCFullYear()-years,month=end.getUTCMonth();
  const day=Math.min(end.getUTCDate(),new Date(Date.UTC(year,month+1,0)).getUTCDate());
  const cutoff=Date.UTC(year,month,day);
  return points.filter(point=>point.time>=cutoff);
}

function validPeriod(period:number){if(!Number.isInteger(period)||period<1)throw new Error('Indicator periods must be positive integers.');}
function validPrices(values:number[]){if(values.some(v=>!Number.isFinite(v)))throw new Error('Indicators require finite closing prices.');}

/** Wilder smoothing, seeded by the first period of price changes. Flat markets are neutral. */
export function rsi(closes:number[],period=14):(number|null)[] {
  validPeriod(period);validPrices(closes);
  const out:(number|null)[]=Array(closes.length).fill(null);
  if(closes.length<=period)return out;
  let gain=0,loss=0;
  const value=()=>gain===0&&loss===0?50:loss===0?100:100-100/(1+gain/loss);
  for(let i=1;i<=period;i++){const change=closes[i]-closes[i-1];gain+=Math.max(0,change);loss+=Math.max(0,-change);}
  gain/=period;loss/=period;out[period]=value();
  for(let i=period+1;i<closes.length;i++){const change=closes[i]-closes[i-1];gain=(gain*(period-1)+Math.max(0,change))/period;loss=(loss*(period-1)+Math.max(0,-change))/period;out[i]=value();}
  return out;
}

/** SMA-seeded EMA. Null until a complete seed window is available. */
function ema(values:number[],period:number):(number|null)[] {
  const out:(number|null)[]=Array(values.length).fill(null);
  if(values.length<period)return out;
  let previous=values.slice(0,period).reduce((a,b)=>a+b,0)/period;
  out[period-1]=previous;
  const weight=2/(period+1);
  for(let i=period;i<values.length;i++){previous=values[i]*weight+previous*(1-weight);out[i]=previous;}
  return out;
}

export function macd(closes:number[],fast=12,slow=26,signalPeriod=9) {
  [fast,slow,signalPeriod].forEach(validPeriod);validPrices(closes);
  if(fast>=slow)throw new Error('MACD fast period must be shorter than slow period.');
  const a=ema(closes,fast),b=ema(closes,slow);
  const line=closes.map((_,i)=>a[i]===null||b[i]===null?null:a[i]!-b[i]!);
  const seeded=ema(line.slice(slow-1).filter((v):v is number=>v!==null),signalPeriod);
  const signal=line.map((_,i)=>i<slow-1?null:seeded[i-(slow-1)]??null);
  const histogram=line.map((v,i)=>v===null||signal[i]===null?null:v-signal[i]!);
  return {line,signal,histogram};
}
