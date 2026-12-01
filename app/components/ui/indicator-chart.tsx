'use client';

import {useMemo,useState} from 'react';
import {scaleLinear} from 'd3-scale';
import {line} from 'd3-shape';
import {macd,rsi} from '@/lib/chart-series';
import type {Bar} from '@/lib/signal-room/model';
import {ChartEmpty,ChartInspector,ChartRange,ChartTable,chartDate,useChartWidth} from './chart-primitives';

export interface IndicatorChartProps {data:Bar[];symbol:string;source:string}
const ranges=[{value:'30',label:'30 bars'},{value:'60',label:'60 bars'},{value:'all',label:'All'}];
const number=(value:number|null|undefined)=>value==null?'Warming up':value.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const timestamp=(time:number)=>`${chartDate(time*1000)} ${new Date(time*1000).toISOString().slice(11,16)} UTC`;

/** Uses the current replay prefix. No future bars or default generated prices. */
export function IndicatorChart({data,symbol,source}:IndicatorChartProps){
  const {ref,width}=useChartWidth(),[range,setRange]=useState('all'),[inspection,setInspection]=useState<number|null>(null);
  const calculated=useMemo(()=>{const closes=data.map(bar=>bar.close),strength=rsi(closes),momentum=macd(closes);return data.map((bar,i)=>({...bar,rsi:strength[i],macd:momentum.line[i],signal:momentum.signal[i],histogram:momentum.histogram[i]}))},[data]);
  const view=useMemo(()=>range==='all'?calculated:calculated.slice(-Number(range)),[calculated,range]);
  const left=10,right=Math.max(90,width-58),count=view.length,index=Math.max(0,Math.min(count-1,inspection??count-1)),active=view[index];
  const step=(right-left)/Math.max(count,1),x=(i:number)=>left+(i+.5)*step;
  const low=Math.min(...view.map(p=>p.low)),high=Math.max(...view.map(p=>p.high)),padding=(high-low)*.1||1;
  const price=scaleLinear().domain(count?[low-padding,high+padding]:[0,1]).nice(4).range([210,15]);
  const strength=scaleLinear().domain([0,100]).range([318,246]);
  const values=view.flatMap(p=>[p.macd,p.signal,p.histogram]).filter((n):n is number=>n!==null);
  const extent=Math.max(.01,...values.map(Math.abs))*1.15;
  const momentum=scaleLinear().domain([-extent,extent]).range([430,351]);
  const path=(key:'rsi'|'macd'|'signal',y:(n:number)=>number)=>line<typeof view[number]>().defined(p=>p[key]!==null).x((_,i)=>x(i)).y(p=>y(p[key]!))(view)||'';
  const move=(clientX:number,svg:SVGSVGElement)=>{const rect=svg.getBoundingClientRect();setInspection(Math.max(0,Math.min(count-1,Math.floor(((clientX-rect.left)*width/rect.width-left)/step))))};
  return <div ref={ref} className="research-chart indicator-chart">
    <div className="research-chart-toolbar"><div><span className="research-chart-eyebrow">{symbol} / INDICATOR LENS</span><span className="research-chart-caption">{source}</span></div><ChartRange value={range} options={ranges} label="Indicator visible bars" onChange={next=>{setRange(next);setInspection(null)}}/></div>
    {active?<>
      <div className="research-chart-readouts"><span>Close <b>{number(active.close)}</b></span><span>Wilder RSI 14 <b>{number(active.rsi)}</b></span><span>MACD <b>{number(active.macd)}</b></span><span>Signal <b>{number(active.signal)}</b></span></div>
      <p className="research-chart-caption">{timestamp(active.time)}</p>
      <svg width={width} height={458} viewBox={`0 0 ${width} 458`} role="img" aria-label={`${symbol} candles, Wilder RSI 14, MACD 12/26/9. ${source}. Use the bar slider to inspect.`} onPointerMove={e=>{if(e.pointerType==='mouse')move(e.clientX,e.currentTarget)}} onPointerDown={e=>move(e.clientX,e.currentTarget)} onPointerLeave={()=>setInspection(null)}>
        {price.ticks(4).map(tick=><g key={tick}><line x1={left} x2={right} y1={price(tick)} y2={price(tick)} className="research-grid"/><text x={right+8} y={price(tick)+3}>{tick.toLocaleString('en-US',{maximumFractionDigits:1})}</text></g>)}
        {view.map((bar,i)=>{const color=bar.close>=bar.open?'var(--sr-up,#83c9b7)':'var(--sr-down,#d8a7ab)',body=Math.max(1,Math.min(11,step*.64));return <g key={bar.time}><line x1={x(i)} x2={x(i)} y1={price(bar.high)} y2={price(bar.low)} stroke={color}/><rect x={x(i)-body/2} y={Math.min(price(bar.open),price(bar.close))} width={body} height={Math.max(1,Math.abs(price(bar.open)-price(bar.close)))} fill={color}/></g>})}
        <text x={left} y={234}>WILDER RSI / 14</text><rect x={left} width={right-left} y={strength(70)} height={strength(30)-strength(70)} fill="#b9acf20c"/>
        {[30,50,70].map(value=><g key={value}><line x1={left} x2={right} y1={strength(value)} y2={strength(value)} className="research-grid" strokeDasharray="3 4"/><text x={right+8} y={strength(value)+4}>{value}</text></g>)}
        <path d={path('rsi',strength)} fill="none" stroke="var(--sr-accent,#b9acf2)" strokeWidth={1.6}/>
        <text x={left} y={340}>MACD / 12, 26, 9</text><line x1={left} x2={right} y1={momentum(0)} y2={momentum(0)} className="research-grid"/>
        {view.map((point,i)=>point.histogram===null?null:<rect key={point.time} x={x(i)-Math.max(1,step*.65)/2} width={Math.max(1,step*.65)} y={Math.min(momentum(0),momentum(point.histogram))} height={Math.max(.5,Math.abs(momentum(point.histogram)-momentum(0)))} fill={point.histogram>=0?'var(--sr-up,#83c9b7)':'var(--sr-down,#d8a7ab)'} fillOpacity={.6}/>)}
        <path d={path('macd',momentum)} fill="none" stroke="var(--chart-blue,#9dcced)" strokeWidth={1.5}/><path d={path('signal',momentum)} fill="none" stroke="var(--sr-gold,#d9c791)" strokeWidth={1.4}/>
        {[-extent,0,extent].map(value=><text key={value} x={right+8} y={momentum(value)+3}>{value.toFixed(1)}</text>)}
        <line x1={x(index)} x2={x(index)} y1={15} y2={430} className="research-crosshair"/>
        <text x={left} y={451}>{new Date(view[0].time*1000).toISOString().slice(0,10)}</text><text x={right} y={451} textAnchor="end">{new Date(view.at(-1)!.time*1000).toISOString().slice(0,10)}</text>
      </svg>
      <ChartInspector count={count} index={index} onChange={setInspection} label="Inspect indicator bar" description={`${timestamp(active.time)}. Close ${number(active.close)}. RSI ${number(active.rsi)}. MACD ${number(active.macd)}. Signal ${number(active.signal)}.`}/>
      <p className="research-chart-note">Blue: MACD. Gold: signal. Bars: difference. Calculated from revealed closes only. RSI needs 15 bars; MACD signal needs 34. EMA averages use an SMA seed. Indicators describe this snapshot; they do not establish an algorithm’s performance.</p>
      <ChartTable caption={`${symbol}: ${source}, revealed bars only`} headers={['Time UTC','Open','High','Low','Close','RSI 14','MACD','Signal','Histogram']} rows={view.map(p=>[timestamp(p.time),number(p.open),number(p.high),number(p.low),number(p.close),number(p.rsi),number(p.macd),number(p.signal),number(p.histogram)])}/>
    </>:<ChartEmpty>Import or connect a chart snapshot to inspect its indicators.</ChartEmpty>}
  </div>;
}
