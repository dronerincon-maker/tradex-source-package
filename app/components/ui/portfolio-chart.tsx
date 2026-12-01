'use client';

import {useId,useMemo,useState} from 'react';
import {scaleLinear,scaleUtc} from 'd3-scale';
import {curveStepAfter,line,area} from 'd3-shape';
import {calendarWindow,withDrawdown,type EquityObservation,type DrawdownObservation} from '@/lib/chart-series';
import {ChartEmpty,ChartInspector,ChartRange,ChartTable,axisMoney,chartDate,chartMoney,useChartWidth} from './chart-primitives';

export interface PortfolioChartProps {data:EquityObservation[];label:string;color?:string;basis:'net'|'gross'}
const ranges=[{value:'1',label:'1Y'},{value:'3',label:'3Y'},{value:'all',label:'All'}];

/** Adapted from the supplied value/drawdown chart to real closed-trade P&L. */
export function PortfolioChart({data,label,color='#9dcced',basis}:PortfolioChartProps){
  const {ref,width}=useChartWidth(),uid=useId().replace(/:/g,'');
  const [range,setRange]=useState('all'),[inspection,setInspection]=useState<number|null>(null);
  const [compare,setCompare]=useState(false);
  const full=useMemo(()=>withDrawdown(data),[data]);
  const view=useMemo(()=>calendarWindow(full,range==='all'?null:Number(range)),[full,range]);
  const showComparison=basis==='net'&&compare;
  const chart=useMemo(()=>{
    const left=8,right=Math.max(90,width-58),bottom=380;
    const start=view[0]?.time??0,end=view.at(-1)?.time??1;
    const x=scaleUtc().domain([new Date(start),new Date(Math.max(start+1,end))]).range([left,right]);
    const values=view.flatMap(p=>showComparison?[p.value,p.beforeFees??p.value]:[p.value]);
    const lo=Math.min(0,...values),hi=Math.max(1,...values),pad=(hi-lo)*.08;
    const y=scaleLinear().domain([lo-pad,hi+pad]).nice(4).range([238,14]);
    const lowest=Math.min(0,...view.map(p=>p.drawdown));
    const dd=scaleLinear().domain([0,Math.min(-1,lowest)]).range([294,bottom]);
    const equity=line<DrawdownObservation>().x(p=>x(p.time)).y(p=>y(p.value)).curve(curveStepAfter);
    const before=line<DrawdownObservation>().x(p=>x(p.time)).y(p=>y(p.beforeFees??p.value)).curve(curveStepAfter);
    const fill=area<DrawdownObservation>().x(p=>x(p.time)).y0(y(0)).y1(p=>y(p.value)).curve(curveStepAfter);
    const drawdown=area<DrawdownObservation>().x(p=>x(p.time)).y0(dd(0)).y1(p=>dd(p.drawdown)).curve(curveStepAfter);
    return {x,y,dd,left,right,bottom,lowest,equity,before,fill,drawdown};
  },[view,width,showComparison]);
  const index=Math.max(0,Math.min(view.length-1,inspection??view.length-1)),active=view[index];
  const move=(clientX:number,svg:SVGSVGElement)=>{
    const rect=svg.getBoundingClientRect(),time=chart.x.invert((clientX-rect.left)*width/rect.width).getTime();
    // Last recorded close at this time, retaining same-day source trade order.
    let lo=0,hi=view.length;while(lo<hi){const mid=(lo+hi)>>>1;if(view[mid].time<=time)lo=mid+1;else hi=mid;}
    setInspection(Math.max(0,lo-1));
  };
  return <div ref={ref} className="research-chart portfolio-detail-chart">
    <div className="research-chart-toolbar"><div><span className="research-chart-eyebrow">{label} / {basis==='net'?'NET':'GROSS'} BACKTEST P&amp;L</span><strong className="research-chart-value">{active?chartMoney(active.value):'No observations'}</strong><span className="research-chart-caption">{active?`${chartDate(active.time)} · ${active.trade===0?'Report start':`Trade ${active.trade}`}`:''}</span></div><ChartRange value={range} options={ranges} label="Equity date range" onChange={next=>{setRange(next);setInspection(null)}}/></div>
    {active?<>
      <div className="research-chart-readouts"><span>Closed drawdown <b>{chartMoney(active.drawdown)}</b></span><span>Deepest in view <b>{chartMoney(chart.lowest)}</b></span>{basis==='net'&&<label><input type="checkbox" checked={compare} onChange={event=>setCompare(event.target.checked)}/> Compare before fees</label>}</div>
      <svg width={width} height={414} viewBox={`0 0 ${width} 414`} role="img" aria-label={`${label} cumulative closed-trade P&L and dollar drawdown. Use the inspection slider for each observation.`} onPointerMove={e=>{if(e.pointerType==='mouse')move(e.clientX,e.currentTarget)}} onPointerDown={e=>move(e.clientX,e.currentTarget)} onPointerLeave={()=>setInspection(null)}>
        <defs><linearGradient id={`${uid}-equity`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity={.2}/><stop offset="1" stopColor={color} stopOpacity={0}/></linearGradient></defs>
        {chart.y.ticks(4).map(tick=><g key={tick}><line x1={chart.left} x2={chart.right} y1={chart.y(tick)} y2={chart.y(tick)} className="research-grid"/><text x={chart.right+9} y={chart.y(tick)+4}>{axisMoney(tick)}</text></g>)}
        <path d={chart.fill(view)||''} fill={`url(#${uid}-equity)`}/>
        {showComparison&&<path d={chart.before(view)||''} stroke="#9dacba" strokeDasharray="5 4" strokeWidth={1.2} fill="none"/>}
        <path d={chart.equity(view)||''} stroke={color} strokeWidth={1.7} fill="none"/>
        <text x={chart.left} y={278}>DRAWDOWN / USD</text><line x1={chart.left} x2={chart.right} y1={chart.dd(0)} y2={chart.dd(0)} className="research-grid"/>
        <path d={chart.drawdown(view)||''} fill="#d6a6a51c" stroke="#d6a6a5" strokeWidth={1}/><text x={chart.right+9} y={chart.bottom}>{axisMoney(chart.lowest)}</text>
        {chart.x.ticks(width<500?2:5).map(tick=><text key={tick.getTime()} x={chart.x(tick)} y={407} textAnchor={chart.x(tick)<40?'start':'middle'}>{new Intl.DateTimeFormat('en-US',{month:'short',year:'2-digit',timeZone:'UTC'}).format(tick)}</text>)}
        <line x1={chart.x(active.time)} x2={chart.x(active.time)} y1={14} y2={chart.bottom} className="research-crosshair"/><circle cx={chart.x(active.time)} cy={chart.y(active.value)} r={4} fill={color} stroke="#0c1823" strokeWidth={2}/>
      </svg>
      <ChartInspector count={view.length} index={index} onChange={setInspection} label="Inspect algorithm trade" description={`${label}, ${chartDate(active.time)}, trade ${active.trade}. P&L ${chartMoney(active.value)}. Drawdown ${chartMoney(active.drawdown)}.`}/>
      <p className="research-chart-note">Cumulative P&amp;L from report start. Drawdown retains the full prior peak when you change the date range. Closed trades only; intratrade risk can be larger.{showComparison?' Dashed line: before commissions.':''}</p>
      <ChartTable caption={`${label}: original closed-trade observations, ${basis==='net'?'after':'before'} fees`} headers={['Trade','Exit date','P&L USD','Drawdown USD']} rows={view.map(p=>[p.trade===0?'Start':p.trade,chartDate(p.time),chartMoney(p.value),chartMoney(p.drawdown)])}/>
    </>:<ChartEmpty>No verified equity observations are available for this report.</ChartEmpty>}
  </div>;
}
