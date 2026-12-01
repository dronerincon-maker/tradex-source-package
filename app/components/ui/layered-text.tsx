'use client';
import {useEffect,useRef,type CSSProperties} from 'react';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';

interface LayeredTextProps {
 lines?: Array<{top:string;bottom:string}>;
 fontSize?:string;
 fontSizeMd?:string;
 lineHeight?:number;
 lineHeightMd?:number;
 className?:string;
}
const defaultLines=[{top:'\u00a0',bottom:'THE'},{top:'THE',bottom:'FUTURE'},{top:'FUTURE',bottom:'OF'},{top:'OF',bottom:'FUTURES'},{top:'FUTURES',bottom:'\u00a0'}];
export function LayeredText({lines=defaultLines,fontSize='88px',fontSizeMd='38px',lineHeight=70,lineHeightMd=32,className=''}:LayeredTextProps){
 const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  if(!root.current)return;
  const element=root.current;gsap.registerPlugin(ScrollTrigger);
  const media=gsap.matchMedia();
  media.add({desktop:'(min-width:768px) and (hover:hover)',mobile:'(max-width:767px), (hover:none)',reduce:'(prefers-reduced-motion:reduce)'},context=>{
   if(context.conditions?.reduce)return;
   const tracks=element.querySelectorAll('.layered-text-track');
   const height=context.conditions?.desktop?lineHeight:lineHeightMd;
   if(context.conditions?.desktop){
    const timeline=gsap.timeline({paused:true}).to(tracks,{y:-height,duration:.8,ease:'power2.out',stagger:.08});
    const play=()=>timeline.play();
    const reverse=()=>{if(!element.matches(':hover')&&!element.contains(document.activeElement))timeline.reverse()};
    element.addEventListener('mouseenter',play);element.addEventListener('mouseleave',reverse);element.addEventListener('focusin',play);element.addEventListener('focusout',reverse);
    return()=>{element.removeEventListener('mouseenter',play);element.removeEventListener('mouseleave',reverse);element.removeEventListener('focusin',play);element.removeEventListener('focusout',reverse)};
   }
   gsap.to(tracks,{y:-height,ease:'none',stagger:.08,scrollTrigger:{trigger:element,start:'top 85%',end:'center 40%',scrub:.7,invalidateOnRefresh:true}});
  });
  return()=>media.revert();
 },[lines,lineHeight,lineHeightMd]);
 const words=lines.map(l=>l.bottom.trim()).filter(Boolean).join(' ');
 return <div ref={root} className={`footer-layered ${className}`} style={{'--layer-font':fontSize,'--layer-font-mobile':fontSizeMd,'--layer-height':`${lineHeight}px`,'--layer-height-mobile':`${lineHeightMd}px`} as CSSProperties}>
  <div className="footer-layered-label"><span>TRADEXLABS / BUILT FOR WHAT COMES NEXT</span><i aria-hidden="true"/></div>
  <a className="layered-text-link" href="#top" aria-label={`${words}. Back to top`}>
   <ul className="layered-text-rows" aria-hidden="true">{lines.map((line,index)=><li className={index%2===0?'layered-row layer-top':'layered-row layer-side'} key={index} style={{'--layer-x':`${(index-Math.floor(lines.length/2))*35}px`,'--layer-x-mobile':`${(index-Math.floor(lines.length/2))*16}px`} as CSSProperties}><div className="layered-text-track"><p>{line.top}</p><p>{line.bottom}</p></div></li>)}</ul>
  </a><span className="footer-layered-hint">THE FUTURE OF FUTURES. <span>BACK TO TOP ↗</span></span>
 </div>
}
