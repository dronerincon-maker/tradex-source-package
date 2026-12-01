'use client';

import {useRef,useState,type CSSProperties} from 'react';
import {useGSAP} from '@gsap/react';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {ArrowUpRight,Monitor,Smartphone} from 'lucide-react';
import {Button,ButtonLink} from './button';
import {AssistantLink} from './assistant-link';
import TradeXWorkspace from './tradex-workspace';
import {MobileTerminal} from './mobile-terminal';
import {cn} from '@/lib/utils';

gsap.registerPlugin(useGSAP,ScrollTrigger);

/** One expanding product reveal between the portfolio and community. */
export function CinematicHero({className}:{className?:string}){
 const root=useRef<HTMLElement>(null),video=useRef<HTMLVideoElement>(null);
 const [device,setDevice]=useState<'desktop'|'mobile'>('desktop');
 const showResearch=()=>{
  setDevice('desktop');
  history.replaceState(null,'','#backtests');
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  requestAnimationFrame(()=>{
   const target=document.getElementById('backtests');if(!target)return;
   const top=target.getBoundingClientRect().top+scrollY-80;
   const request=new CustomEvent('tradex:scroll-to',{cancelable:true,detail:{top,immediate:matchMedia('(prefers-reduced-motion: reduce)').matches}});
   if(window.dispatchEvent(request))window.scrollTo({top,behavior:'instant'});
  });
 };
 useGSAP(()=>{
  const section=root.current;if(!section)return;
  const media=gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)',()=>{
   const stage=section.querySelector('.cf-workspace-stage');
   const card=section.querySelector('.cf-workspace-card');
   const mobile=section.querySelector('.cf-mobile-device');
   if(!stage||!card||!mobile)return;
   const v=video.current;
   let target=0;
   const seek=()=>{if(v&&v.readyState>=2&&!v.seeking&&Math.abs(v.currentTime-target)>.025)v.currentTime=target};
   const timeline=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{
    id:'cinematic-workspace',trigger:stage,start:'top 90%',end:'top 15%',
    scrub:.65,invalidateOnRefresh:true,
    onUpdate:self=>{if(v&&Number.isFinite(v.duration)){target=Math.max(0,v.duration-.05)*self.progress;seek()}},
   }});
   timeline.fromTo(card,{y:50,scale:.94,rotationX:5,borderRadius:28},{y:0,scale:1,rotationX:0,borderRadius:18,duration:1},0)
    .fromTo(mobile,{y:90,rotationY:-16,rotationX:7,scale:.88},{y:0,rotationY:0,rotationX:0,scale:1,duration:1},0);
   v?.addEventListener('seeked',seek);
   v?.addEventListener('loadeddata',seek);
   return()=>{v?.removeEventListener('seeked',seek);v?.removeEventListener('loadeddata',seek)};
  });
  return()=>media.revert();
 },{scope:root});
 return <section ref={root} id="app-preview" className={cn('cinematic-workspace',className)} aria-label="Desktop and mobile workspace">
  <span id="founder-finale" className="cf-anchor" aria-hidden="true"/>
  <div className="cf-grid" aria-hidden="true"/>
  <div className="cf-stars" aria-hidden="true">{['#adcbd3','#cbb99c','#c9aab3','#adc3b6'].map((color,index)=><i key={color} style={{'--star-color':color,'--star-x':`${13+index*23}%`,'--star-y':`${index%2?78:12}%`} as CSSProperties}/>)}</div>
  <div id="device-experience" className="cf-workspace-stage">
   <div className="cf-workspace-card">
    <div className="cf-stage-heading"><span><Monitor size={15}/><Smartphone size={13}/> DESKTOP + MOBILE</span><ButtonLink href="/app">Member access <ArrowUpRight size={14}/></ButtonLink></div>
    <div className="cf-device-switch" role="group" aria-label="Preview device"><Button aria-pressed={device==='desktop'} onClick={()=>setDevice('desktop')}><Monitor size={14}/>Desktop</Button><Button aria-pressed={device==='mobile'} onClick={()=>setDevice('mobile')}><Smartphone size={14}/>Mobile</Button></div>
    <div className="cf-devices" data-device={device}>
     <div id="backtests" className="cf-desktop-workspace"><TradeXWorkspace/></div>
     <div className="cf-mobile-device"><MobileTerminal videoRef={video} onOpenResearch={showResearch}/></div>
    </div>
    <div className="cf-workspace-bottom"><div className="cf-workspace-actions"><AssistantLink surface="evidence-bench">Ask Prop Oracle</AssistantLink><ButtonLink href="#founder-seat" className="cf-primary">Apply for access <ArrowUpRight size={16}/></ButtonLink></div></div>
   </div>
  </div>
 </section>;
}
