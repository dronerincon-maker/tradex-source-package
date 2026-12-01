'use client';

import {useEffect,useRef,useState} from 'react';
import {animate,motion,useInView,useMotionValue,useReducedMotion,type AnimationPlaybackControls} from 'motion/react';
import {cn} from '@/lib/utils';

export interface TestimonialItem {text:string;image:string;name:string;role:string;topic:string}
interface TestimonialsColumnProps {className?:string;testimonials:TestimonialItem[];duration?:number;active?:boolean;paused?:boolean;accessible?:boolean}

/** The two identical groups form one continuous vertical loop. */
export function TestimonialsColumn({className,testimonials,duration=24,active=true,paused=false,accessible=true}:TestimonialsColumnProps){
 const root=useRef<HTMLDivElement>(null),controls=useRef<AnimationPlaybackControls|null>(null);
 const visible=useInView(root),reduced=useReducedMotion(),y=useMotionValue('0%');
 const [hovered,setHovered]=useState(false),[hidden,setHidden]=useState(false);
 useEffect(()=>{const update=()=>setHidden(document.hidden);update();document.addEventListener('visibilitychange',update);return()=>document.removeEventListener('visibilitychange',update)},[]);
 useEffect(()=>{
  y.set('0%');if(reduced||testimonials.length===0)return;
  const animation=animate(y,['0%','-50%'],{duration:Math.max(1,duration),repeat:Infinity,ease:'linear',repeatType:'loop'});
  animation.pause();controls.current=animation;
  return()=>{animation.stop();controls.current=null};
 },[duration,reduced,testimonials.length,y]);
 useEffect(()=>{if(active&&visible&&!paused&&!hovered&&!hidden&&!reduced)controls.current?.play();else controls.current?.pause()},[active,visible,paused,hovered,hidden,reduced,duration,testimonials.length]);
 return <div className={cn('testimonials-column',className)} ref={root} onPointerEnter={event=>{if(event.pointerType==='mouse')setHovered(true)}} onPointerLeave={()=>setHovered(false)} aria-hidden={!accessible||undefined}>
  <motion.div className="testimonials-column-track" style={{y}}>
   {[0,1].map(copy=><div className="testimonials-column-group" key={copy} aria-hidden={copy===1||undefined}>
    {testimonials.map(({text,image,name,role,topic},index)=><article className="testimonial-column-card" key={`${name}-${index}`}>
     <p className="testimonial-card-topic"><i aria-hidden="true"/>{topic}</p>
     <blockquote>“{text}”</blockquote>
     <div className="testimonial-card-person"><img width={40} height={40} src={image} alt="" loading="eager"/><div><p>{name}</p><span>{role}</span></div></div>
     <span className="testimonial-portrait-note">Illustrative portrait</span>
    </article>)}
   </div>)}
  </motion.div>
 </div>;
}
