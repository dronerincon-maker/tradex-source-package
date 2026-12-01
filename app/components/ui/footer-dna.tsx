'use client';
import {memo,useEffect,useId,useRef,useState} from 'react';
import {ArrowDown,Pause,Play} from 'lucide-react';
import {Button,ButtonLink} from './button';
import {MagicText} from './magic-text';
import markup from '@/lib/assets/footer-dna-markup.json';

// Keep React state updates from replacing the canvas and SVG owned by the runtime.
const DNAArtwork=memo(function DNAArtwork({titleId}:{titleId:string}){
 return <div dangerouslySetInnerHTML={{__html:markup.replaceAll('footer-dna-title',titleId)}}/>;
});

export function CandlestickDNA({id='footer-dna',variant='footer'}:{id?:string;variant?:'footer'|'transition'}){
 const titleId=`dna-title-${useId()}`;
 const transition=variant==='transition';
 const root=useRef<HTMLDivElement>(null);const[paused,setPaused]=useState(false);
 useEffect(()=>{
  const element=root.current;if(!element)return;
  let cancelled=false;let dispose:(()=>void)|undefined;
  const observer=new IntersectionObserver(entries=>{
   if(!entries.some(entry=>entry.isIntersecting))return;
   observer.disconnect();
   import('@/lib/assets/footer-dna-runtime').then(({mountFooterDNA})=>{if(!cancelled)dispose=mountFooterDNA(element)});
  },{rootMargin:'300px'});
  observer.observe(element);
  return()=>{cancelled=true;observer.disconnect();dispose?.()};
 },[]);
 function toggle(){const next=!paused;setPaused(next);if(root.current){root.current.dataset.motion=next?'paused':'running';root.current.dispatchEvent(new Event('txl-motion-change'))}}
 return <div ref={root} id={id} className={`footer-dna${transition?' dna-interlude':''}`} data-txl-asset="05-candlestick-dna" data-motion={paused?'paused':'running'}>
  {transition&&<div className="dna-intro"><p className="eyebrow">FOLLOW THE LOGIC</p><h2><MagicText text="From rules to research."/></h2></div>}
  <DNAArtwork titleId={titleId}/>
  <div className="footer-dna-controls">
   <span>{transition?'ORB + PIVOTS / HISTORICAL RESEARCH':'TRADEXLABS / CANDLESTICK DNA'}</span>
   {transition&&<ButtonLink className="dna-research-link" href="#backtests">Inspect the backtests <ArrowDown size={13}/></ButtonLink>}
   <Button onClick={toggle} aria-label={`${paused?'Play':'Pause'} ${transition?'research':'footer'} candlestick ribbon`} aria-pressed={paused}>{paused?<Play size={12}/>:<Pause size={12}/>}<span>{paused?'Play':'Pause'}</span></Button>
  </div>
 </div>
}

export default function FooterDNA(){return <CandlestickDNA/>}
