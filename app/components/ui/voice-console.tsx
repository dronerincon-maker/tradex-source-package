'use client';

import {useEffect,useRef,type FormEvent,type ReactNode} from 'react';
import {Mic,MicOff,Keyboard,Volume2,Square,ArrowUpRight} from 'lucide-react';
import {Button} from './button';
import {AgentOrb} from './agent-orb';
import {voiceOrbState} from '@/lib/voice/orb-state';
import type {useBrowserVoice} from './use-browser-voice';

export interface VoiceLine {id:number;role:'user'|'assistant';text:string}
type Voice=ReturnType<typeof useBrowserVoice>;
interface Props {title:string;label:string;modeLabel:string;voice:Voice;started:boolean;busy:boolean;lines:VoiceLine[];prompt:string;draft:string;onDraft:(value:string)=>void;onAnswer:(value:string)=>void;onStart:(voice:boolean)=>void;onEnd:()=>void;children?:ReactNode;compact?:boolean;inputType?:'text'|'email';inputLabel?:string;canAnswer?:boolean}
const states={idle:'Ready when you are',permission:'Microphone permission',listening:'Listening to you',speaking:'Speaking'};
export function VoiceConsole({title,label,modeLabel,voice,started,busy,lines,prompt,draft,onDraft,onAnswer,onStart,onEnd,children,compact=false,inputType='text',inputLabel='Your answer',canAnswer=true}:Props){
 const transcript=useRef<HTMLDivElement>(null),root=useRef<HTMLElement>(null),stop=useRef(voice.stop);stop.current=voice.stop;
 useEffect(()=>{const node=transcript.current;if(node)node.scrollTo({top:node.scrollHeight,behavior:'instant'})},[lines,voice.interim]);
 useEffect(()=>{const el=root.current;if(!el)return;const observer=new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)stop.current()});observer.observe(el);return()=>observer.disconnect()},[]);
 function submit(event:FormEvent){event.preventDefault();if(draft.trim()&&!busy){voice.interrupt();onAnswer(draft.trim())}}
 return <section ref={root} className={`voice-console ${compact?'voice-console-compact':''}`} aria-label={label}>
  <header className="voice-console-header"><span className="eyebrow">{label}</span><span className="voice-mode-label">{modeLabel}</span></header>
  <div className="voice-console-body">
   <div className="voice-presence" data-state={busy?'thinking':voice.state}>
    <AgentOrb agent={compact?'oracle':'alex'} state={voiceOrbState(busy?'thinking':voice.state, !voice.enabled)}/>
    <p role="status">{busy?'Considering your answer':voice.enabled?states[voice.state]:'VOICE + TEXT'}</p>
    <span className="voice-presence-note">{voice.enabled?'One question at a time.':'A conversation, at your pace.'}</span>
   </div>
   <div className="voice-conversation">
    {!started?<div className="voice-welcome"><h3>{title}</h3><p>{compact?'Ask about setup, firm rules, and parameters. Listen to the answer or read along.':'Tell us how you operate, where your process breaks down, and why you are ready for automation. We are looking for traders who can follow a plan and own the risk. The team reviews every application.'}</p><div className="voice-start-actions"><Button className="voice-primary" onClick={()=>onStart(true)}><Mic size={17}/>{compact?'Talk to Prop Oracle':'Begin guided assessment'}<ArrowUpRight size={15}/></Button><Button className="voice-text-start" onClick={()=>onStart(false)}><Keyboard size={15}/>Prefer to type</Button></div></div>:<>
     <div className="voice-transcript" ref={transcript} role="log" aria-live="polite" aria-relevant="additions" aria-label={`${label} transcript`} data-lenis-prevent>
      {lines.map(line=><div className={`voice-line voice-line-${line.role}`} key={line.id}><span>{line.role==='user'?'YOU':compact?'PROP ORACLE':'TRADEX CONCIERGE'}</span><p>{line.text}</p></div>)}
      {voice.interim&&<div className="voice-line voice-line-user voice-interim"><span>HEARING YOU</span><p>{voice.interim}</p></div>}
     </div>
     {children}
     {canAnswer&&<form className="voice-reply" onSubmit={submit}><label className="sr-only" htmlFor={`${label.replace(/\s/g,'-')}-reply`}>{inputLabel}</label><input id={`${label.replace(/\s/g,'-')}-reply`} type={inputType} autoComplete={inputType==='email'?'email':'off'} placeholder={inputType==='email'?'you@example.com':'Speak or type your answer…'} value={draft} onChange={e=>onDraft(e.target.value)} maxLength={inputType==='email'?254:600} required disabled={busy}/><Button type="submit" disabled={busy||!draft.trim()} aria-label={compact?'Send question':'Use answer'}><ArrowUpRight size={18}/></Button></form>}
     <div className="voice-controls">
      {canAnswer&&<Button disabled={busy||voice.state==='permission'} onClick={()=>voice.enabled?voice.listen():void voice.enable(prompt)} aria-label="Speak an answer"><Mic size={15}/><span>Speak</span></Button>}
      <Button disabled={busy} onClick={()=>voice.enabled?voice.speak(prompt,canAnswer):void voice.enable(prompt,canAnswer)} aria-label="Replay spoken prompt"><Volume2 size={15}/><span>Replay</span></Button>
      {voice.enabled&&<Button onClick={voice.stop}><MicOff size={15}/><span>Text only</span></Button>}
      <Button onClick={onEnd}><Square size={12}/><span>End</span></Button>
     </div>
    </>}
    {voice.error&&<p className="voice-feedback" role="status">{voice.error}</p>}
   </div>
  </div>
  <p className="voice-privacy">Microphone access starts only when you choose voice. Your browser may process speech through its provider. TradeXLabs does not record audio here. {modeLabel!=='GUIDED VOICE'?'Questions and workflow answers go to the configured AI service. Application contact fields are never sent to the AI service.':compact?'Guided responses are prepared examples. No conversation is stored by TradeXLabs here.':'Guided responses are prepared prompts. Your application stays in this page until you choose an email draft.'}</p>
 </section>;
}
