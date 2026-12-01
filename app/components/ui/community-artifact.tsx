'use client';

import dynamic from 'next/dynamic';
import {useCallback,useEffect,useRef,useState} from 'react';
import {Pause,Play,RotateCcw} from 'lucide-react';
import {useGSAP} from '@gsap/react';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {Button} from './button';

const Scene=dynamic(()=>import('./community-scene'),{ssr:false});
gsap.registerPlugin(useGSAP,ScrollTrigger);

/** The illustration has no member counts or live community activity. */
export function CommunityArtifact({channel}:{channel:number}){
 const root=useRef<HTMLDivElement>(null);
 const scrollState=useRef({progress:0});
 const [loaded,setLoaded]=useState(false);
 const [visible,setVisible]=useState(false);
 const [pageVisible,setPageVisible]=useState(false);
 const [reduced,setReduced]=useState(true);
 const [paused,setPaused]=useState(false);
 const [ready,setReady]=useState(false);
 const [failed,setFailed]=useState(false);
 const onReady=useCallback(()=>setReady(true),[]);
 const onError=useCallback(()=>{setFailed(true);setReady(false)},[]);
 useGSAP(()=>{
  const node=root.current;if(!node)return;
  const media=gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)',()=>{
   gsap.fromTo(scrollState.current,{progress:0},{progress:1,ease:'none',
    scrollTrigger:{trigger:node.closest('#community'),start:'top bottom',end:'bottom top',scrub:.65,invalidateOnRefresh:true},
    onUpdate:()=>{node.dataset.scrollProgress=scrollState.current.progress.toFixed(3)},
   });
  });
  return()=>{media.revert();scrollState.current.progress=0};
 },{scope:root});
 useEffect(()=>{
  const node=root.current;if(!node)return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const syncMotion=()=>setReduced(motion.matches);
  const syncPage=()=>setPageVisible(!document.hidden);
  syncMotion();syncPage();
  const preload=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){setLoaded(true);preload.disconnect()}},{rootMargin:'250px'});
  const visibility=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{threshold:.05});
  preload.observe(node);visibility.observe(node);
  motion.addEventListener('change',syncMotion);document.addEventListener('visibilitychange',syncPage);
  return()=>{preload.disconnect();visibility.disconnect();motion.removeEventListener('change',syncMotion);document.removeEventListener('visibilitychange',syncPage)};
 },[]);
 const running=visible&&pageVisible&&!paused&&!reduced;
 return <div ref={root} className="community-artifact" data-ready={ready&&!failed} data-channel={channel} data-motion={reduced?'reduced':running?'running':'paused'} data-renderer={failed?'fallback':ready?'webgl':'loading'}>
  <div className="community-artifact-fallback" aria-hidden="true">
   <svg viewBox="0 0 640 520" fill="none"><ellipse cx="320" cy="285" rx="240" ry="100" stroke="currentColor"/><ellipse cx="320" cy="285" rx="185" ry="77" stroke="currentColor"/>
    <path d="M270 165h37l25 42 25-42h38l-44 69 47 78h-39l-27-49-29 49h-40l49-78z" fill="currentColor"/>
    <g stroke="currentColor"><rect x="80" y="240" width="100" height="70" rx="14"/><path d="M102 262h55m-55 13h40m-40 13h48"/><rect x="440" y="185" width="100" height="70" rx="14"/><path d="M463 239v-24m14 24v-34m14 34v-19m14 19v-30"/><rect x="385" y="340" width="100" height="70" rx="14"/><path d="M408 358h53v25h-30l-12 9v-9h-11z"/></g>
   </svg>
  </div>
  {loaded&&!failed&&<Scene channel={channel} running={running} reduced={reduced} scrollState={scrollState} onReady={onReady} onError={onError}/>}
  <div className="community-artifact-caption"><span>ONE SHARED SPACE</span>{failed?<Button className="community-motion-toggle" onClick={()=>{setReady(false);setFailed(false)}} aria-label="Reload community visual" title="Reload visual"><RotateCcw size={14}/></Button>:ready&&!reduced&&<Button className="community-motion-toggle" onClick={()=>setPaused(p=>!p)} aria-label={paused?'Play community animation':'Pause community animation'}>{paused?<Play size={14}/>:<Pause size={14}/>}</Button>}</div>
 </div>;
}
