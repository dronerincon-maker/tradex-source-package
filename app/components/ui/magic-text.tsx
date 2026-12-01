'use client';
import {useEffect,useRef,useState} from 'react';
import {motion,useReducedMotion,useScroll,useTransform,type MotionValue} from 'motion/react';

export interface MagicTextProps {text:string;className?:string}
function Word({children,progress,range,enabled}:{children:string;progress:MotionValue<number>;range:[number,number];enabled:boolean}){
 const opacity=useTransform(progress,range,[0,1]);
 return <span className="magic-word"><span className="magic-word-shadow">{children}</span><motion.span className="magic-word-ink" style={{opacity:enabled?opacity:1}}>{children}</motion.span></span>;
}
/** Inherits surrounding type styles. Each word fills as its copy enters the viewport. */
export function MagicText({text,className=''}:MagicTextProps){
 const container=useRef<HTMLSpanElement>(null);const reduced=useReducedMotion();const[hydrated,setHydrated]=useState(false);
 const{scrollYProgress}=useScroll({target:container,offset:['start 0.9','start 0.25']});
 useEffect(()=>setHydrated(true),[]);
 const words=text.trim().split(/\s+/).filter(Boolean);
 return <span ref={container} className={`magic-text ${className}`}><span className="magic-text-accessible">{text}</span><span aria-hidden="true" className="magic-text-visual">{words.map((word,i)=><span key={i}><Word progress={scrollYProgress} range={[i/words.length,(i+1)/words.length]} enabled={hydrated&&!reduced}>{word}</Word>{i<words.length-1?' ':null}</span>)}</span></span>;
}
