'use client';
import {useEffect,useRef,useState} from 'react';
import type {IntakeKey,VoiceMode} from '@/lib/voice-content';
export function useVoiceModel(){
 const [configured,setConfigured]=useState(false),[degraded,setDegraded]=useState(false);
 const pending=useRef<AbortController|null>(null);
 useEffect(()=>{const controller=new AbortController();fetch('/api/voice/respond',{signal:controller.signal,cache:'no-store'}).then(r=>r.json()).then(data=>{if(!controller.signal.aborted)setConfigured(data.configured===true)}).catch(()=>{});return()=>{controller.abort();pending.current?.abort();pending.current=null}},[]);
 function cancel(){pending.current?.abort();pending.current=null}
 async function reply(mode:VoiceMode,message:string,step?:IntakeKey,history:{role:'user'|'assistant';content:string}[]=[]):Promise<string|null>{
  if(!configured)return null;cancel();const controller=new AbortController();pending.current=controller;
  const timer=setTimeout(()=>controller.abort(),20000);
  try{const response=await fetch('/api/voice/respond',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode,message,step,history:history.slice(-6)}),signal:controller.signal});if(!response.ok)throw new Error('unavailable');const data=await response.json();if(typeof data.reply!=='string'||!data.reply.trim())throw new Error('empty');setDegraded(false);return data.reply}
  catch{if(pending.current===controller)setDegraded(true);return null}
  finally{clearTimeout(timer);if(pending.current===controller)pending.current=null}
 }
 return {configured,degraded,reply,cancel,label:configured?(degraded?'GUIDED FALLBACK':'AI ENABLED'):'GUIDED VOICE'};
}
