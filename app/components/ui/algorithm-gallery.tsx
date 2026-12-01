'use client';

import {useRef,type CSSProperties,type KeyboardEvent} from 'react';
import {ArrowDownRight,Check} from 'lucide-react';
import {PORTFOLIO,calendarPoints} from '@/lib/portfolio';
import StackLoader from './stack-loader';

// Use every closed trade, positioned by date, from the same commission-adjusted
// reports as the full chart. Each thumbnail has its own USD scale.
const items=PORTFOLIO.map(strategy=>{
  const points=calendarPoints(strategy.data.net.equity);
  const first=points[0].time,last=points[points.length-1].time;
  const values=points.map(point=>point.value),min=Math.min(...values),max=Math.max(...values);
  const path=points.map((point,index)=>`${index?'L':'M'}${(4+(point.time-first)/(last-first||1)*232).toFixed(2)},${(84-(point.value-min)/(max-min||1)*78).toFixed(2)}`).join(' ');
  return {...strategy,path};
});

export function AlgorithmGallery({selected,onSelect}:{selected:string;onSelect:(id:string)=>void}){
  const buttons=useRef<(HTMLButtonElement|null)[]>([]);
  function move(event:KeyboardEvent<HTMLButtonElement>,index:number){
    let next=index;
    if(event.key==='ArrowRight'||event.key==='ArrowDown')next=(index+1)%items.length;
    else if(event.key==='ArrowLeft'||event.key==='ArrowUp')next=(index-1+items.length)%items.length;
    else if(event.key==='Home')next=0;
    else if(event.key==='End')next=items.length-1;
    else return;
    event.preventDefault();buttons.current[next]?.focus();onSelect(items[next].id);
  }
  return <StackLoader items={items}><div className="algo-card-grid" role="group" aria-label="Select an algorithm to view its backtest">{items.map((strategy,index)=><button key={strategy.id} ref={element=>{buttons.current[index]=element}} type="button" className="algo-select-card" style={{'--stack-color':strategy.color} as CSSProperties} aria-label={`Show ${strategy.label} backtest`} aria-pressed={selected===strategy.id} aria-controls="portfolio-comparison" onClick={()=>onSelect(strategy.id)} onKeyDown={event=>move(event,index)}>
    <span className="algo-card-top"><span>{strategy.family==='orb'?'Opening range':'Pivot structure'}</span><span className="algo-card-check">{selected===strategy.id?<Check size={12}/>:String(index+1).padStart(2,'0')}</span></span>
    <strong>{strategy.label}</strong>
    <svg className="algo-card-curve" viewBox="0 0 240 90" fill="none" aria-hidden="true"><path className="algo-card-gridlines" d="M0 15H240 M0 45H240 M0 75H240 M40 0V90 M120 0V90 M200 0V90"/><path d={strategy.path} stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/></svg>
    <span className="algo-card-bottom"><span>{strategy.data.trades.toLocaleString('en-US')} trades</span><ArrowDownRight size={16}/></span>
  </button>)}</div><p className="algo-card-note">Net backtest curves. Each shown at its own scale.</p></StackLoader>;
}
