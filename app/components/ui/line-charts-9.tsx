'use client';

import {useId,type ComponentProps,type CSSProperties} from 'react';
import {CartesianGrid,ComposedChart,Line,ReferenceDot,ResponsiveContainer,Tooltip,XAxis,YAxis,type TooltipContentProps} from 'recharts';
import {cn} from '@/lib/utils';
import type {CalendarPoint} from '@/lib/portfolio';

export type ChartConfig=Record<string,{label?:string;color:string}>;
export type AlgoLinePoint=CalendarPoint & {trade:number};
const date=(time:number)=>new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(time);
const money=(value:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:2}).format(value);
const axis=(value:number)=>Math.abs(value)>=1000?`${value<0?'−':''}$${Math.abs(value)/1000}k`:`${value<0?'−':''}$${Math.abs(value)}`;

/** The supplied shadcn chart container, scoped to the existing TradeX theme. */
export function ChartContainer({config,className,children,...props}:ComponentProps<'div'> & {config:ChartConfig}){
  const id=useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const colors=Object.fromEntries(Object.entries(config).map(([key,item])=>[`--color-${key}`,item.color])) as CSSProperties;
  return <div data-slot="chart" data-chart={`chart-${id}`} className={cn('algo-line-chart',className)} style={colors} {...props}>
    <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{width:900,height:380}}>{children}</ResponsiveContainer>
  </div>;
}
export const ChartTooltip=Tooltip;

function EquityTooltip({active,payload}:Pick<TooltipContentProps,'active'|'payload'>){
  const point=payload?.[0]?.payload as AlgoLinePoint|undefined;
  if(!active||!point)return null;
  return <div className="algo-line-tooltip"><span>{date(point.time)}</span><strong>{money(point.value)}</strong><small>{point.trade===0?'Report start':`Trade ${point.trade.toLocaleString('en-US')}`} · After commissions</small></div>;
}

/** Line Chart 9, adapted to exact TradeX observations instead of the demo balance. */
export function LineChart9({data,color,label}:{data:AlgoLinePoint[];color:string;label:string}){
  const uid=useId().replace(/[^a-zA-Z0-9_-]/g,''),last=data.at(-1);
  if(!last)return <div className="algo-chart-loading" role="status">No verified observations available.</div>;
  // Tick labels are calendar years, independent of same-day trade observations.
  // Explicit ticks avoid Recharts treating every trade timestamp as an axis tick.
  const first=data[0],firstYear=new Date(first.time).getUTCFullYear(),lastYear=new Date(last.time).getUTCFullYear();
  const years=Array.from({length:lastYear-firstYear+1},(_,index)=>Date.UTC(firstYear+index,0,1));
  const ticks=years.filter(time=>time>=first.time&&time<=last.time);
  return <ChartContainer config={{value:{label:'Net backtest P&L',color}}} role="group" aria-label={`${label} historical equity. Focus the chart and use left or right arrows to inspect trades.`}>
    <ComposedChart data={data} margin={{top:24,right:14,left:0,bottom:10}} accessibilityLayer>
      <defs>
        <pattern id={`${uid}-dots`} width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r=".8" fill="#a5b8d6" fillOpacity={.12}/></pattern>
        <filter id={`${uid}-glow`} x="-10%" y="-20%" width="120%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="5" floodColor={color} floodOpacity={.4}/></filter>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${uid}-dots)`} pointerEvents="none"/>
      <CartesianGrid strokeDasharray="4 8" stroke="#a6b8d5" strokeOpacity={.16} vertical={false}/>
      <XAxis dataKey="time" type="number" scale="time" domain={['dataMin','dataMax']} ticks={ticks} axisLine={false} tickLine={false} tick={{fontSize:10,fill:'#95a6c1'}} tickMargin={13} minTickGap={35} tickFormatter={value=>String(new Date(value).getUTCFullYear())}/>
      <YAxis axisLine={false} tickLine={false} tick={{fontSize:10,fill:'#95a6c1'}} tickFormatter={axis} tickMargin={9} width={52} tickCount={5} domain={['auto','auto']}/>
      <ChartTooltip content={props=><EquityTooltip {...props}/>} cursor={{strokeDasharray:'3 4',stroke:'#a8bad4',strokeOpacity:.5}} isAnimationActive={false}/>
      <Line type="linear" dataKey="value" name="Net backtest P&L" stroke="var(--color-value)" strokeWidth={2} filter={`url(#${uid}-glow)`} dot={false} activeDot={{r:5,fill:color,stroke:'#f3f6fb',strokeWidth:1.5}} isAnimationActive={false}/>
      <ReferenceDot x={last.time} y={last.value} r={4} fill={color} stroke="#f3f6fb" strokeWidth={1.5}/>
    </ComposedChart>
  </ChartContainer>;
}
