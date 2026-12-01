'use client';
import {animate,motion,useInView,useMotionValue,useReducedMotion,useTransform} from 'motion/react';
import {useEffect,useRef} from 'react';
const spectral=['#8bcfd9','#a8d4ad','#e6cd98','#dda8ae','#aebedb'];
/** A single spectral pass, retaining readable copy before hydration and after playback. */
export function DiaTextReveal({text,colors=spectral,textColor='currentColor',duration=1.5,delay=0,className=''}:{text:string;colors?:string[];textColor?:string;duration?:number;delay?:number;className?:string}){
 const ref=useRef<HTMLSpanElement>(null);const inView=useInView(ref,{once:true,amount:.35});const reduced=useReducedMotion();const position=useMotionValue(120);
 const gradient=useTransform(position,pos=>{
  const palette=colors.length?colors:spectral;
  return `linear-gradient(100deg,transparent ${pos-18}%,${palette.map((color,i)=>`${color} ${pos-16+i*32/Math.max(1,palette.length-1)}%`).join(',')},transparent ${pos+18}%)`;
 });
 useEffect(()=>{if(!inView||reduced)return;position.set(-20);const animation=animate(position,120,{duration,delay,ease:[.22,1,.36,1]});return()=>{animation.stop();position.set(120)}},[inView,reduced,position,duration,delay]);
 return <span ref={ref} className={`dia-text ${className}`} style={{color:textColor}}><span className="dia-text-base">{text}</span><motion.span className="dia-text-sweep" aria-hidden="true" style={{backgroundImage:gradient}}>{text}</motion.span></span>;
}
export {DiaTextReveal as DiaText};
