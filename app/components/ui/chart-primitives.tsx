'use client';

import {useEffect,useRef,useState,type ReactNode} from 'react';
import './research-charts.css';

export const chartMoney=(value:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:2}).format(value);
export const chartDate=(time:number)=>new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(time);
export const axisMoney=(value:number)=>Math.abs(value)>=1000?`${(value/1000).toFixed(Math.abs(value)%1000===0?0:1)}k`:value.toFixed(0);

export function useChartWidth(){
  const ref=useRef<HTMLDivElement>(null),[width,setWidth]=useState(800);
  useEffect(()=>{if(!ref.current)return;const observer=new ResizeObserver(([e])=>setWidth(Math.max(180,Math.round(e.contentRect.width))));observer.observe(ref.current);return()=>observer.disconnect()},[]);
  return {ref,width};
}

export function ChartRange({value,options,onChange,label}:{value:string;options:{value:string;label:string}[];onChange:(v:string)=>void;label:string}){
  return <div className="research-chart-ranges" role="group" aria-label={label}>{options.map(option=><button type="button" key={option.value} aria-pressed={value===option.value} onClick={()=>onChange(option.value)}>{option.label}</button>)}</div>;
}

export function ChartTable({caption,headers,rows}:{caption:string;headers:string[];rows:(string|number)[][]}){
  const [open,setOpen]=useState(false);
  return <details className="research-chart-table" onToggle={event=>setOpen(event.currentTarget.open)}><summary>View chart data <span>{rows.length.toLocaleString('en-US')} observations</span></summary>{open&&<div tabIndex={0} role="region" aria-label={caption}><table><caption>{caption}</caption><thead><tr>{headers.map(header=><th key={header} scope="col">{header}</th>)}</tr></thead><tbody>{rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j}>{cell}</td>)}</tr>)}</tbody></table></div>}</details>;
}

export function ChartInspector({count,index,onChange,label,description}:{count:number;index:number;onChange:(n:number)=>void;label:string;description:string}){
  return <label className="research-chart-inspector"><span>{label}</span><input type="range" min={0} max={Math.max(0,count-1)} step={1} value={index} onChange={event=>onChange(Number(event.target.value))} aria-label={label} aria-valuetext={description}/><small>Drag to inspect</small></label>;
}

export function ChartEmpty({children}:{children:ReactNode}){return <div className="research-chart-empty" role="status">{children}</div>}
