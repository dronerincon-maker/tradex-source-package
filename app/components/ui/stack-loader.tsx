// Adapted from the user-supplied Hyperiux Vault stack-to-spread component.
// Built using Hyperiux Vault: https://vault.hyperiux.com
'use client';

import {useRef,useState,type ReactNode} from 'react';
import {useGSAP} from '@gsap/react';
import gsap from 'gsap';
import {SplitText} from 'gsap/dist/SplitText';
import {ArrowRight,RotateCcw} from 'lucide-react';
import type {CSSProperties} from 'react';
import './stack-loader.css';

gsap.registerPlugin(useGSAP,SplitText);

export type StackItem={id:string;label:string;color:string;path:string};

export default function StackLoader({items,children}:{items:StackItem[];children:ReactNode}){
  const root=useRef<HTMLDivElement>(null);
  const timeline=useRef<gsap.core.Timeline|null>(null);
  const observer=useRef<IntersectionObserver|null>(null);
  const [complete,setComplete]=useState(true);

  useGSAP(()=>{
    const media=gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)',()=>{
      const element=root.current!;
      const overlay=element.querySelector('.algo-stack-intro');
      const content=element.querySelector('.algo-stack-content');
      const cards=gsap.utils.toArray<HTMLElement>('.algo-stack-layer',element);
      const wrapper=element.querySelector('.algo-stack-pile');
      const text=SplitText.create(element.querySelectorAll('.algo-stack-words'),{type:'words',aria:'none'});
      const words=text.words;

      gsap.set(overlay,{autoAlpha:1});
      gsap.set(content,{autoAlpha:0});
      setComplete(false);

      const tl=gsap.timeline({paused:true,defaults:{ease:'power3.out'},onComplete:()=>setComplete(true)});
      timeline.current=tl;
      tl.addLabel('enter',0)
        .set(overlay,{autoAlpha:1},'enter')
        .set(content,{autoAlpha:0},'enter')
        .fromTo(wrapper,{yPercent:500,opacity:0},{yPercent:0,opacity:1,duration:.55},'enter')
        .fromTo(cards,{opacity:0,scale:1,yPercent:0},{opacity:1,duration:.45,stagger:.04},'enter')
        .fromTo(words,{rotateX:90,opacity:0,transformPerspective:1000,transformOrigin:'50% 100%'},{rotateX:0,opacity:1,duration:.5,stagger:.08},'enter+=.3')
        .addLabel('stack',.45)
        .to(cards,{zIndex:index=>index,scale:index=>1+index*.15,yPercent:index=>-index*20,duration:.85,stagger:{each:.04,from:'end'},ease:'power3.inOut'},'stack')
        .addLabel('spread','stack+=1.15')
        .to(cards,{scale:1,yPercent:index=>-(110*(cards.length-1))/2+index*110,duration:.85,stagger:{each:.025,from:'end'},ease:'power3.inOut'},'spread')
        .to(words,{rotateX:90,opacity:0,transformOrigin:'50% 0%',duration:.45,stagger:.04},'spread+=.65')
        .addLabel('reveal','spread+=1.2')
        .to(cards,{opacity:0,duration:.35,stagger:{each:.06,from:'end'}},'reveal')
        .to(overlay,{autoAlpha:0,duration:.35},'reveal+=.2')
        .to(content,{autoAlpha:1,duration:.5},'reveal+=.2');

      observer.current=new IntersectionObserver(entries=>{
        if(entries.some(entry=>entry.isIntersecting)){
          tl.play();
          observer.current?.disconnect();
        }
      },{threshold:.35});
      observer.current.observe(element);

      return()=>{
        observer.current?.disconnect();
        observer.current=null;
        timeline.current=null;
        text.revert();
        setComplete(true);
      };
    });
    return()=>media.revert();
  },{scope:root});

  function toggleIntro(){
    const tl=timeline.current;
    if(!tl)return;
    observer.current?.disconnect();
    if(complete){setComplete(false);tl.restart();}
    else tl.progress(1);
  }

  return <div ref={root} className="algo-stack" data-intro={complete?'complete':'active'}>
    <div className="algo-stack-toolbar"><span>Choose your algorithm</span><button type="button" onClick={toggleIntro} className="algo-stack-control" aria-label={complete?'Replay algorithm intro':'Skip algorithm intro'}>{complete?<RotateCcw size={12}/>:<ArrowRight size={13}/>}<span>{complete?'Replay':'Skip intro'}</span></button></div>
    <div className="algo-stack-stage">
      <div className="algo-stack-content" inert={!complete}>{children}</div>
      <div className="algo-stack-intro" aria-hidden="true">
        <p className="algo-stack-words algo-stack-left">Opening range</p>
        <div className="algo-stack-pile">{items.map((item,index)=><div key={item.id} className="algo-stack-layer" style={{'--stack-color':item.color,zIndex:index} as CSSProperties}><span>{item.label}</span><svg viewBox="0 0 240 90" fill="none"><path d={item.path} stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke"/></svg></div>)}</div>
        <p className="algo-stack-words algo-stack-right">Pivot structure</p>
        <p className="algo-stack-words algo-stack-caption">Four algorithms. One suite.</p>
      </div>
    </div>
  </div>;
}
