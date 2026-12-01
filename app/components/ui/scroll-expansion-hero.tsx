'use client';

import {useRef, type ReactNode, type RefObject} from 'react';
import {useGSAP} from '@gsap/react';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** Adapted from the supplied ScrollExpandMedia composition. One native scroll
 * timeline owns the reveal, alongside the site's existing Lenis clock. */
export default function ScrollExpansionHero({children,stageRef}:{children:ReactNode;stageRef:RefObject<HTMLDivElement|null>}) {
  const root=useRef<HTMLDivElement>(null);
  useGSAP(()=>{
    const media=gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)',()=>{
      const timeline=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{
        id:'vsl-scroll-expansion',trigger:root.current,start:'top 85%',end:'top -60%',scrub:.65,invalidateOnRefresh:true,
      }});
      timeline.fromTo('.founder-film-frame',{
        '--media-width':()=>innerWidth<700?'76%':'48%',
        '--media-height':()=>innerWidth<700?'45%':'62%',
        borderRadius:24,
      },{'--media-width':'100%','--media-height':'100%',borderRadius:0,duration:1},0)
      .fromTo('.expansion-ambient',{opacity:.6,scale:1.06},{opacity:0,scale:1.15,duration:.85},0)
      .fromTo('.expansion-title-left',{xPercent:0,opacity:1},{xPercent:-100,opacity:0,duration:.55},.12)
      .fromTo('.expansion-title-right',{xPercent:0,opacity:1},{xPercent:100,opacity:0,duration:.55},.12)
      .fromTo('.expansion-hint',{opacity:1},{opacity:0,duration:.3},.05);
    });
    return()=>media.revert();
  },{scope:root});
  return <div ref={root} className="film-cinema scroll-expansion-hero"><div ref={stageRef} className="film-cinema-stage">
    <div className="expansion-ambient" aria-hidden="true"><img src="/assets/01-precision.jpg" alt="" loading="lazy"/><div/></div>
    {children}
    <div className="expansion-title" aria-hidden="true"><span className="expansion-title-left">Your rules.</span><span className="expansion-title-right">In motion.</span></div>
    <span className="expansion-hint" aria-hidden="true">SCROLL TO STEP INSIDE <span>↓</span></span>
  </div></div>;
}
