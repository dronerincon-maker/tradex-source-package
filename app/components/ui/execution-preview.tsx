'use client';

import {useEffect,useRef,useState} from 'react';
import {Check,Pause,Play,Server,ShieldCheck,Terminal} from 'lucide-react';
import {Button} from './button';

const events=[
 {label:'OnBarUpdate()',detail:'Evaluate the configured conditions'},
 {label:'Risk checks',detail:'Sizing · loss limits · session window'},
 {label:'Order submitted',detail:'NinjaScript → simulation account'},
 {label:'Accepted → Working',detail:'Order-state callbacks received'},
 {label:'Execution update',detail:'Example fill reported by Sim101'},
];

export function ExecutionPreview(){
 const root=useRef<HTMLDivElement>(null);
 const [step,setStep]=useState(0),[paused,setPaused]=useState(false);
 useEffect(()=>{
  const node=root.current;if(!node)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let visible=false,timer:ReturnType<typeof setInterval>|undefined;
  const sync=()=>{clearInterval(timer);if(visible&&!paused&&!reduced.matches&&!document.hidden)timer=setInterval(()=>setStep(s=>(s+1)%events.length),2100);else if(reduced.matches)setStep(4)};
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});observer.observe(node);
  document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
  return()=>{clearInterval(timer);observer.disconnect();document.removeEventListener('visibilitychange',sync);reduced.removeEventListener('change',sync)};
 },[paused]);
 return <div ref={root} className="execution-preview">
  <div className="execution-server"><div className="execution-rack" aria-hidden="true"><i/><i/><i/><i/></div><div><span>MANAGED WINDOWS SERVER</span><h4>Preloaded. Ready to configure.</h4></div><i aria-hidden="true"/></div>
  <div className="execution-engines"><span><Check size={11}/> ORB × 2</span><span><Check size={11}/> PIVOTS × 2</span></div>
  <div className="execution-heading"><Terminal size={18}/><h4>NinjaScript<br/>live execution</h4></div>
  <div className="execution-mode"><span>SIM101 · ANIMATED EXAMPLE</span><Button onClick={()=>setPaused(v=>!v)} aria-label={paused?'Play execution preview':'Pause execution preview'}>{paused?<Play size={13}/>:<Pause size={13}/>}</Button></div>
  <ol className="execution-events" aria-label="Example NinjaScript order lifecycle">{events.map((event,index)=><li key={event.label} data-active={index===step} data-complete={index<step}><span className="execution-index">{index<step?<Check size={11}/>:String(index+1).padStart(2,'0')}</span><div><strong>{event.label}</strong><span>{event.detail}</span></div></li>)}</ol>
  <p className="execution-note"><ShieldCheck size={13}/>Illustration of an execution flow. No live account, real orders, or trading result.</p>
 </div>;
}
