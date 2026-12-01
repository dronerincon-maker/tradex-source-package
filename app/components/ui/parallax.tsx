'use client';
import {useRef, type ReactNode} from 'react';
import {useGSAP} from '@gsap/react';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** Shared scrolling clock. Owns only these section layers, never the pinned experiences. */
export function ParallaxComponent({children}:{children:ReactNode}){
 const root=useRef<HTMLElement>(null);
 useGSAP(()=>{
  if(!root.current)return;
  const media=gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)',()=>{
   const lenis=new Lenis({autoRaf:false,lerp:.085,smoothWheel:true,syncTouch:false,anchors:{offset:-32,duration:1.25},prevent:node=>Boolean(node.closest('dialog,[data-lenis-prevent],.oracle-conversation-content,.workspace-sidebar'))});
   const tick=(time:number)=>lenis.raf(time*1000);
   lenis.on('scroll',ScrollTrigger.update);gsap.ticker.add(tick);
   const scrollTo=(event:Event)=>{const request=event as CustomEvent<{top:number;immediate:boolean}>;if(!Number.isFinite(request.detail?.top))return;event.preventDefault();lenis.scrollTo(request.detail.top,{immediate:request.detail.immediate,duration:.9,force:true})};
   window.addEventListener('tradex:scroll-to',scrollTo);
   const ctx=gsap.context(()=>{
    const distance=()=>innerWidth<700?.4:1;
    const hero=root.current?.querySelector<HTMLElement>('.journey-direct');
    const approach=root.current?.querySelector<HTMLElement>('#approach');
    const vsl=approach?.querySelector<HTMLElement>('.founder-film-frame');
    if(hero&&vsl){
     // The cinema stage holds naturally with CSS sticky while this handoff fills the viewport.
     const intoFilm=gsap.timeline({defaults:{ease:'none',duration:1},scrollTrigger:{
      id:'hero-into-vsl',trigger:hero,start:'top top',endTrigger:approach,
      end:'top top',scrub:.7,invalidateOnRefresh:true,
     }});
     intoFilm.addLabel('handoff',0)
      .to(hero.querySelector('.hero-copy'),{y:()=>-190*distance(),autoAlpha:0,duration:.7},'handoff')
      .fromTo(hero.querySelector('.hero-visual'),{yPercent:0,scale:1.1},{yPercent:30,scale:1.25},'handoff')
     .to(hero.querySelector('.hero-controls'),{autoAlpha:0,duration:.3},'handoff');
    }
    // Keep triggers stationary; animate their children at independent depths.
    gsap.utils.toArray<HTMLElement>('.capabilities,.dna-interlude,.firms-section,.backtest-section,.community-section,.membership,.founder-terms,.reviews,.closing').forEach((section,index)=>{
     const heading=section.querySelector('.capability-heading,.split-heading,.review-heading') || section.querySelector('h2');
     if(heading)gsap.fromTo(heading,{y:()=>45*distance()},{y:()=>-18*distance(),ease:'none',scrollTrigger:{id:`section-depth-${index}`,trigger:section,start:'clamp(top bottom)',end:'top 12%',scrub:.65,invalidateOnRefresh:true}});
     const top=section.querySelector('.section-top');
     if(top)gsap.fromTo(top,{y:()=>20*distance()},{y:()=>-8*distance(),ease:'none',scrollTrigger:{trigger:section,start:'clamp(top bottom)',end:'top 12%',scrub:.65,invalidateOnRefresh:true}});
    });
    gsap.utils.toArray<HTMLElement>('.capability-grid,.engine-grid,.community-grid,.pricing-grid,.firm-list').forEach((grid,index)=>{
     const timeline=gsap.timeline({scrollTrigger:{id:`component-depth-${index}`,trigger:grid,start:'clamp(top 95%)',end:'top 30%',scrub:.7,invalidateOnRefresh:true}});
     Array.from(grid.children).forEach((card,i)=>timeline.fromTo(card,{y:()=>(28+(i%3)*18)*distance()},{y:0,ease:'none'},0));
    });
    gsap.utils.toArray<HTMLElement>('.capability-card').forEach(card=>{
     const visual=card.querySelector('.capability-visual>div');
     if(visual)gsap.fromTo(visual,{y:()=>20*distance()},{y:()=>-20*distance(),ease:'none',scrollTrigger:{trigger:card,start:'top bottom',end:'bottom top',scrub:.6,invalidateOnRefresh:true}});
    });
    gsap.utils.toArray<HTMLElement>('.setup-visual,.editorial').forEach((scene,index)=>{
     const image=scene.querySelector(':scope>img');
     if(image)gsap.fromTo(image,{yPercent:-9,scale:1.2},{yPercent:9,scale:1.2,ease:'none',scrollTrigger:{id:`image-depth-${index}`,trigger:scene,start:'top bottom',end:'bottom top',scrub:.7}});
     const copy=scene.querySelector('.editorial-caption');
     if(copy)gsap.fromTo(copy,{y:()=>40*distance()},{y:()=>-40*distance(),ease:'none',scrollTrigger:{trigger:scene,start:'top bottom',end:'bottom top',scrub:.7,invalidateOnRefresh:true}});
    });
    const orbit=root.current?.querySelector('.community-orbits');
    if(orbit)gsap.fromTo(orbit,{y:18,rotate:-8},{y:-18,rotate:8,ease:'none',scrollTrigger:{trigger:orbit.parentElement,start:'top bottom',end:'bottom top',scrub:1}});
   },root);
   let disposed=false,interacted=false,frame=0;
   const initialHash=window.location.hash;
   const markInteracted=()=>{interacted=true};
   const inputs=['wheel','touchstart','pointerdown','keydown'] as const;
   inputs.forEach(event=>window.addEventListener(event,markInteracted,{passive:true}));
   // Native hash scrolling can run before fonts and the scroll scenes are measured.
   // Restore it once after layout settles, without overriding any visitor input.
   const finishLayout=()=>{frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(()=>{
    if(disposed)return;
    const top=window.scrollY;lenis.resize();ScrollTrigger.refresh();
    let target:HTMLElement|null=null;
    if(initialHash&&!interacted&&window.location.hash===initialHash){try{target=document.getElementById(decodeURIComponent(initialHash.slice(1)))}catch{}}
    lenis.scrollTo(target||top,{immediate:true,force:true,offset:target?-32:0});
    inputs.forEach(event=>window.removeEventListener(event,markInteracted));
   })})};
   const loaded=()=>{void document.fonts.ready.then(()=>{if(!disposed)finishLayout()})};
   if(document.readyState==='complete')loaded();else window.addEventListener('load',loaded,{once:true});
   return()=>{disposed=true;cancelAnimationFrame(frame);window.removeEventListener('load',loaded);window.removeEventListener('tradex:scroll-to',scrollTo);inputs.forEach(event=>window.removeEventListener(event,markInteracted));ctx.revert();gsap.ticker.remove(tick);lenis.off('scroll',ScrollTrigger.update);lenis.destroy()};
  });
  return()=>media.revert();
 },{scope:root});
 return <main ref={root}>{children}</main>;
}
