'use client';

import {useEffect,useId,useRef,useState} from 'react';
import {ArrowUpRight,Expand,X} from 'lucide-react';
import {getImageProps} from 'next/image';
import {Button} from './button';
import './proof-pair.css';

export type ProofAsset={src:string;label:string;caption:string;alt:string;source:string;width:number;height:number;window?:[number,number,number,number]};

/** A viewBox isolates a complete certificate from its original collage.
 * The original documents, amounts and pre-existing name redactions stay unchanged. */
function ProofImage({asset}:{asset:ProofAsset}){
 const box=asset.window||[0,0,asset.width,asset.height];
 const clipId=useId().replace(/:/g,'');
 const {props}=getImageProps({src:asset.src,alt:asset.alt,width:asset.width,height:asset.height});
 return <svg className="proof-original" style={{aspectRatio:`${box[2]} / ${box[3]}`}} viewBox={box.join(' ')} role="img" aria-label={asset.alt} preserveAspectRatio="xMidYMid meet"><defs><clipPath id={clipId}><rect x={box[0]} y={box[1]} width={box[2]} height={box[3]}/></clipPath></defs><image href={props.src} x={0} y={0} width={asset.width} height={asset.height} clipPath={`url(#${clipId})`}/></svg>;
}

function ProofDialog({asset,close}:{asset:ProofAsset;close:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  const previous=document.activeElement as HTMLElement|null;
  const overflow=document.body.style.overflow;document.body.style.overflow='hidden';dialog.current?.showModal();
  return()=>{document.body.style.overflow=overflow;previous?.focus({preventScroll:true})};
 },[]);
 return <dialog ref={dialog} className="proof-dialog" aria-labelledby="proof-dialog-title" onCancel={close} onClick={event=>{if(event.target===dialog.current)close()}}>
  <div className="proof-dialog-heading"><h3 id="proof-dialog-title">{asset.label}</h3><Button onClick={close} aria-label="Close proof"><X size={20}/></Button></div>
  <ProofImage asset={asset}/><p>{asset.caption}</p><a href={asset.source} target="_blank" rel="noopener noreferrer">View original source <ArrowUpRight size={14}/></a>
 </dialog>;
}

export function ProofPair({items}:{items:[ProofAsset,ProofAsset]}){
 const [selected,setSelected]=useState<ProofAsset|null>(null);
 return <div className="proof-pair">
  {items.map(asset=><figure key={asset.label} className="proof-item"><Button className="proof-image-button" onClick={()=>setSelected(asset)} aria-label={`Enlarge ${asset.label}`}><ProofImage asset={asset}/><span className="proof-expand"><Expand size={14}/></span></Button><figcaption><strong>{asset.label}</strong><span>{asset.caption}</span></figcaption></figure>)}
  {selected&&<ProofDialog asset={selected} close={()=>setSelected(null)}/>}
 </div>;
}
