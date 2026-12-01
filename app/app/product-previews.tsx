'use client';
import {Button} from '@/components/ui/button';
import {useEffect,useRef,useState} from 'react';
import {X} from 'lucide-react';

const sheets={ORB:['Opening range','Session-aware window','Entry conditions','Defined breakout parameters','Exit conditions','Defined stop and target parameters'],PIVOTS:['Market structure','Pivot-level conditions','Entry conditions','Defined structure triggers','Risk coordination','Shared account risk parameters']};
export function RuleDrawer({engine,close}:{engine:'ORB'|'PIVOTS';close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null),start=useRef(0);const [drag,setDrag]=useState(0);
 useEffect(()=>{const previous=document.activeElement as HTMLElement;ref.current?.showModal();const overflow=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=overflow;previous?.focus({preventScroll:true})}},[]);
 return <dialog className="rule-drawer" ref={ref} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}} aria-labelledby="rule-title"><div className="drawer-content" style={{transform:`translateY(${drag}px)`}}><Button className="drawer-grip" aria-label="Drag down or click to close rule sheet" onClick={close} onPointerDown={e=>{start.current=e.clientY;e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))setDrag(Math.max(0,e.clientY-start.current))}} onPointerUp={e=>{e.currentTarget.releasePointerCapture(e.pointerId);if(drag>100)close();else setDrag(0)}}><span/></Button><Button className="dialog-close" onClick={close} aria-label="Close rule sheet"><X size={20}/></Button><p className="eyebrow">ENGINE RULE SHEET / PREVIEW</p><h2 id="rule-title">{engine} Engine</h2><p>Every condition, visible before execution.</p><dl>{sheets[engine].map((s,i)=>i%2===0?<dt key={s}>{s}</dt>:<dd key={s}>{s}</dd>)}</dl><p className="preview-note">Structure preview. Your installed version supplies the exact conditions and configured values. No orders can be placed here.</p></div></dialog>
}

export {Community} from './app-experience';
