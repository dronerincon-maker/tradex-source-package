'use client';
import {useEffect,useRef,useState} from 'react';
import {ConversationProvider,useConversation} from '@elevenlabs/react';
import {ArrowUpRight,ArrowLeft,Mic,MicOff,Keyboard,Square,Check,ShieldCheck} from 'lucide-react';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {Button} from '@/components/ui/button';
import {AgentOrb} from '@/components/ui/agent-orb';
import {voiceOrbState} from '@/lib/voice/orb-state';
import {intakeQuestions,type IntakeAnswers} from '@/lib/voice-content';
import {fitComplete,missingFitKeys,validatedFitAnswer} from '@/lib/fit-agent';
import {oracle} from '@/components/member/oracle/oracle-client';
import VoiceApplication from './voice-application';

export default function FitAssessment(){
 const [guided,setGuided]=useState(false),[review,setReview]=useState<IntakeAnswers>();
 useEffect(()=>{const open=(event:Event)=>{const input=(event as CustomEvent).detail?.answers;if(!input||typeof input!=='object')return;const clean:IntakeAnswers={};for(const [key,value] of Object.entries(input)){const a=validatedFitAnswer({key,value});if(a)clean[a.key]=a.value}if(fitComplete(clean)){setReview(clean);window.dispatchEvent(new Event('tradex-fit-stop'))}};window.addEventListener('tradex-review-fit',open);return()=>window.removeEventListener('tradex-review-fit',open)},[]);
 useEffect(()=>{const frame=requestAnimationFrame(()=>ScrollTrigger.refresh());return()=>cancelAnimationFrame(frame)},[guided,review]);
 if(guided||review)return <div className="fit-guided"><Button className="fit-back" onClick={()=>{setGuided(false);setReview(undefined)}}><ArrowLeft size={14}/>Back to voice assessment</Button><VoiceApplication initialAnswers={review}/></div>;
 return <ConversationProvider><FitConversation onGuided={()=>setGuided(true)} onReview={setReview}/></ConversationProvider>;
}

function FitConversation({onGuided,onReview}:{onGuided:()=>void;onReview:(answers:IntakeAnswers)=>void}){
 const [configured,setConfigured]=useState<boolean|null>(null),[starting,setStarting]=useState(false),[notice,setNotice]=useState(''),[draft,setDraft]=useState(''),[textOnly,setTextOnly]=useState(false),[muted,setMuted]=useState(false),[answers,setAnswers]=useState<IntakeAnswers>({}),[pendingReview,setPendingReview]=useState(false);
 const [awaitingReply,setAwaitingReply]=useState(false);
 const [lines,setLines]=useState<{role:string;text:string;id:string}[]>([]);
 const root=useRef<HTMLElement>(null),transcript=useRef<HTMLDivElement>(null),request=useRef<AbortController|null>(null),sequence=useRef(0),generation=useRef(0),answersRef=useRef<IntakeAnswers>({});
 const conversation=useConversation({micMuted:textOnly?undefined:muted,
  onConnect:()=>{setStarting(false);setAwaitingReply(false);setNotice('')},
  onDisconnect:()=>{setStarting(false);setAwaitingReply(false);setNotice('Conversation ended. Your assessment draft remains on this page.')},
  onError:()=>{setStarting(false);setAwaitingReply(false);setNotice('The voice connection could not be established. Try again or continue with the written assessment.')},
  onMessage:({role,message,event_id})=>{setAwaitingReply(role==='user');setLines(previous=>{
   const id=event_id===undefined?`${role}-${++sequence.current}`:`${role}-${event_id}`;
   const next={role,text:message,id};return previous.some(line=>line.id===id)?previous.map(line=>line.id===id?next:line):[...previous,next].slice(-60);
  })},
  clientTools:{record_fit_answer:(input)=>{
   const answer=validatedFitAnswer(input);if(!answer)return 'Not saved. Pick a question from the assessment and keep the answer short, without contact details.';
   answersRef.current={...answersRef.current,[answer.key]:answer.value};setAnswers(answersRef.current);return 'Added to the visitor’s local, editable draft. Nothing submitted.';
  },
  ask_prop_oracle:async(input)=>{try{const answer=await oracle.publicQuery({question:String(input.question||'').slice(0,2000),mode:['RULES','EDUCATION'].includes(String(input.mode))?input.mode as 'RULES'|'EDUCATION':'CSM'});return `STATUS: ${answer.status}\nANSWER: ${answer.answer}\nLIMITATIONS: ${answer.limitations.join(' ')}\nCITATIONS: ${answer.citations.map(c=>`${c.title} (${c.locator}; ${c.url})`).join('; ')||'none'}`}catch{return 'Evidence lookup failed. Say so; do not invent an answer.'}},
  // The close. Alex says the closing line, then asks the page to open the review screen. The page waits for the
  // agent to finish speaking before switching, because unmounting this component ends the session.
  advance_to_review:()=>{
   const missing=missingFitKeys(answersRef.current);
   if(missing.length)return `Not opened. Still unanswered: ${missing.join(', ')}. Ask those, record them with record_fit_answer, then call advance_to_review again.`;
   setPendingReview(true);return 'The review screen is opening on the page now. Do not ask further questions. The visitor adds their name and email there and chooses whether to send the application.';
  }},
 });
 const latest=useRef(conversation);latest.current=conversation;answersRef.current=answers;
 const connected=conversation.status==='connected',busy=starting||conversation.status==='connecting';
 const count=intakeQuestions.filter(q=>answers[q.id]).length;
 function stop(){setAwaitingReply(false);generation.current++;request.current?.abort();latest.current.endSession();setStarting(false)}
 useEffect(()=>{const controller=new AbortController();fetch('/api/elevenlabs/session',{signal:controller.signal}).then(r=>r.json()).then(data=>setConfigured(Boolean(data.configured))).catch(()=>{if(!controller.signal.aborted)setConfigured(false)});return()=>controller.abort()},[]);
 useEffect(()=>{const node=root.current;if(!node)return;const hidden=()=>{if(document.hidden){generation.current++;request.current?.abort();latest.current.endSession();setStarting(false)}};
  const observer=new IntersectionObserver(([entry])=>{if(!entry.isIntersecting){generation.current++;request.current?.abort();latest.current.endSession();setStarting(false)}});observer.observe(node);document.addEventListener('visibilitychange',hidden);
  const endOther=()=>{generation.current++;request.current?.abort();latest.current.endSession();setStarting(false)};window.addEventListener('tradex-voice-takeover',endOther);window.addEventListener('tradex-fit-stop',endOther);window.addEventListener('tradex-film-play',endOther);
  return()=>{generation.current++;request.current?.abort();latest.current.endSession();observer.disconnect();document.removeEventListener('visibilitychange',hidden);window.removeEventListener('tradex-voice-takeover',endOther);window.removeEventListener('tradex-fit-stop',endOther);window.removeEventListener('tradex-film-play',endOther)};
 },[]);
 useEffect(()=>{if(transcript.current)transcript.current.scrollTop=transcript.current.scrollHeight},[lines]);
 useEffect(()=>{if(!pendingReview)return;if(connected&&conversation.isSpeaking)return;const timeout=setTimeout(()=>{stop();onReview(answersRef.current)},connected?1500:0);return()=>clearTimeout(timeout)},[pendingReview,connected,conversation.isSpeaking]);
 useEffect(()=>{if(!connected)return;const timeout=setTimeout(()=>{stop();setNotice('The seven-minute assessment limit has been reached. Review your draft or continue in writing.')},420000);return()=>clearTimeout(timeout)},[connected]);
 async function start(withText:boolean){
  if(busy||connected)return;
  if(!configured){setNotice('The ElevenLabs specialist is being connected. You can complete the written fit assessment now.');return}
  window.dispatchEvent(new Event('tradex-voice-takeover'));
  const token=++generation.current;setStarting(true);setNotice('');setTextOnly(withText);setMuted(false);setPendingReview(false);
  const controller=new AbortController();request.current=controller;
  try{const response=await fetch('/api/elevenlabs/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({consent:true}),signal:controller.signal});const data=await response.json();
   if(!response.ok)throw new Error(data.error==='rate_limited'?'Please wait ten minutes before starting another voice session. The written assessment is available.':'The voice specialist is unavailable right now. Please use the written assessment.');
   if(generation.current!==token)return;
   setLines([]);setAnswers({});answersRef.current={};await conversation.startSession({signedUrl:data.signedUrl,connectionType:'websocket',textOnly:withText,overrides:{conversation:{textOnly:withText}},dynamicVariables:{surface:'fit-assessment',oracle_ready:true,knowledge_scope:'public_sources',review_available:true,text_only:withText,workspace_mode:'demo'}});
  }catch(error){if(generation.current===token){setStarting(false);setNotice(error instanceof Error&&error.name!=='AbortError'?error.message:'Connection cancelled.')}}
 }
 function send(event:React.FormEvent){event.preventDefault();if(!draft.trim()||!connected)return;setAwaitingReply(true);conversation.sendUserMessage(draft.trim());setDraft('')}
 return <section ref={root} className="fit-agent" aria-label="TradeXLabs fit specialist">
  <div className="fit-agent-top"><span>AUTOMATION ACCESS / FIT ASSESSMENT</span><span>{connected?'ELEVENLABS · CONNECTED':configured?'ELEVENLABS · READY':'AI VOICE · SETUP IN PROGRESS'}</span></div>
  <div className="fit-agent-grid">
   <div className="fit-presence"><AgentOrb agent="alex" state={voiceOrbState(busy?'connecting':connected?conversation.isSpeaking?'speaking':'listening':'idle',textOnly,muted,connected&&awaitingReply&&!conversation.isSpeaking)} getInputVolume={()=>latest.current.getInputVolume()} getOutputVolume={()=>latest.current.getOutputVolume()}/><span className="fit-agent-name">Alex<span>TradeXLabs AI fit specialist</span></span><p role="status">{busy?'Connecting…':connected?awaitingReply&&!conversation.isSpeaking?'Alex is thinking':textOnly?'Text conversation':muted?'Microphone muted':conversation.isSpeaking?'Alex is speaking':'Listening to you':'Let’s find the friction.'}</p><div className="fit-points"><span><Check size={12}/>One question at a time</span><span><ShieldCheck size={12}/>You review before sending</span></div></div>
   <div className="fit-conversation">{!connected&&!lines.length?<div className="fit-intro"><p className="eyebrow">APPLICATION STARTS HERE</p><h3>Still second-guessing<br/><span>the next trade?</span></h3><p>Tell Alex what gets in the way. Emotion, execution, or setup.</p><p>Four minutes. Review before you send. No payment.</p><div className="fit-start-actions"><Button className="voice-primary" disabled={busy||configured===null} onClick={()=>start(false)}><Mic size={16}/>Start my fit assessment<ArrowUpRight size={16}/></Button><Button className="voice-text-start" onClick={onGuided}><Keyboard size={15}/>Complete it in writing</Button></div>{configured&&<Button className="fit-text-chat" disabled={busy} onClick={()=>start(true)}>Chat with Alex by text</Button>}</div>:<><div className="fit-transcript" ref={transcript} role="log" aria-live="polite" aria-label="Fit assessment transcript" data-lenis-prevent>{lines.map(line=><div className={`voice-line voice-line-${line.role==='user'?'user':'assistant'}`} key={line.id}><span>{line.role==='user'?'YOU':'ALEX · AI FIT SPECIALIST'}</span><p>{line.text}</p></div>)}</div><div className="fit-progress"><span>{count} / {intakeQuestions.length} TOPICS COVERED</span><div style={{'--fit-progress':`${count/intakeQuestions.length*100}%`} as React.CSSProperties}/></div>{connected&&<form className="voice-reply" onSubmit={send}><label className="sr-only" htmlFor="fit-reply">Reply to Alex</label><input id="fit-reply" value={draft} maxLength={600} onChange={e=>{setDraft(e.target.value);conversation.sendUserActivity()}} placeholder="Speak or type your answer"/><Button type="submit" disabled={!draft.trim()} aria-label="Send reply"><ArrowUpRight size={18}/></Button></form>}<div className="fit-call-controls">{connected&&!textOnly&&<Button onClick={()=>setMuted(v=>!v)}>{muted?<Mic size={14}/>:<MicOff size={14}/>} {muted?'Unmute':'Mute'}</Button>}{(connected||busy)&&<Button onClick={stop}><Square size={12}/>End conversation</Button>}{!connected&&!busy&&<Button onClick={()=>start(textOnly)}>Start a new conversation</Button>}<Button onClick={()=>{stop();onGuided()}}>Use written assessment</Button></div>{fitComplete(answers)&&<Button className="voice-primary" onClick={()=>{stop();onReview(answers)}}>Review my assessment<ArrowUpRight size={16}/></Button>}</>}
   {notice&&<p className="fit-notice" role="status">{notice}</p>}{busy&&<Button className="fit-cancel" onClick={stop}>Cancel connection</Button>}
   </div>
  </div>
  <p className="fit-disclosure">Alex is an AI assistant, not a human adviser. Starting a chat sends your voice or typed responses to ElevenLabs and its model provider. Please keep account credentials, payment details, and contact information out of the conversation. Add contact details only on the review screen. Nothing is submitted or reserved by this chat.</p>
 </section>;
}
