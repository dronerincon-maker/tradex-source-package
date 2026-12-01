'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,Check,Copy,RotateCcw} from 'lucide-react';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {Button} from '@/components/ui/button';
import {VoiceConsole,type VoiceLine} from '@/components/ui/voice-console';
import {useBrowserVoice} from '@/components/ui/use-browser-voice';
import {useVoiceModel} from '@/components/ui/use-voice-model';
import {intakeQuestions,contactPrompt,namePrompt,emailPrompt,reviewPrompt,normalizeSpokenEmail,validEmail,applicationText,applicationMailto,type IntakeAnswers} from '@/lib/voice-content';
const Q=intakeQuestions.length;
const bookingCandidate=process.env.NEXT_PUBLIC_BOOKING_URL?.trim()||'';
const bookingUrl=/^https:\/\/(?:cal\.com|calendly\.com)\/[^\s]+$/.test(bookingCandidate)?bookingCandidate:'';
function questionAt(step:number){return step<Q?intakeQuestions[step].question:step===Q?contactPrompt:step===Q+1?namePrompt:step===Q+2?emailPrompt:reviewPrompt}
export default function VoiceApplication({initialAnswers}:{initialAnswers?:IntakeAnswers}={}){
 const [started,setStarted]=useState(Boolean(initialAnswers)),[step,setStep]=useState(initialAnswers?Q:0),[answers,setAnswers]=useState<IntakeAnswers>(initialAnswers||{}),[name,setName]=useState(''),[email,setEmail]=useState(''),[consent,setConsent]=useState(false),[draft,setDraft]=useState(''),[lines,setLines]=useState<VoiceLine[]>(initialAnswers?[{id:0,role:'assistant',text:contactPrompt}]:[]),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const model=useVoiceModel(),counter=useRef(0),generation=useRef(0),locked=useRef(false);
 const voice=useBrowserVoice(answer);
 function append(role:VoiceLine['role'],text:string){setLines(current=>[...current,{id:++counter.current,role,text}])}
 useEffect(()=>{const frame=requestAnimationFrame(()=>{
  // Dynamic form height changes must not move the visitor out of an active voice session.
  const top=window.scrollY;ScrollTrigger.refresh();window.scrollTo({top,behavior:'instant'});
 });return()=>cancelAnimationFrame(frame)},[started,step]);
 useEffect(()=>()=>{generation.current++},[]);
 function start(withVoice:boolean){setStarted(true);setNotice('');const prompt=questionAt(step);if(!lines.length)append('assistant',prompt);if(withVoice)void voice.enable(prompt,step<Q+3);else voice.stop()}
 function end(){generation.current++;locked.current=false;setBusy(false);model.cancel();voice.stop();setStarted(false);setNotice('Session paused. Your answers remain here until you restart or leave the page.')}
 function advance(next:number,ack=''){setStep(next);const text=`${ack?`${ack} `:''}${questionAt(next)}`;append('assistant',text);voice.speak(text,next<Q+3)}
 async function answer(raw:string){
  const value=raw.trim().slice(0,600);if(!value||locked.current||step>=Q+3)return;voice.interrupt();setDraft('');setNotice('');
  if(step===Q){
   if(/^(yes|yeah|yep|sure|okay|ok|please|i agree|add|continue)\b/i.test(value)){append('user','Yes, add contact details to my draft.');setConsent(true);advance(Q+1);return}
   if(/^(no|not|decline|keep|skip)\b/i.test(value)){append('user','Keep my overview without contact details.');setConsent(false);setStep(Q+3);append('assistant','Your overview stays on this page. No contact details were collected. You can add them later if you want the team to review your application.');voice.speak('Your overview stays on this page. No contact details were collected.',false);return}
   setNotice('Say yes to add contact details, or no to keep your overview here.');voice.speak('Would you like to add contact details? Please say yes or no.');return;
  }
  if(step===Q+2){const normalized=normalizeSpokenEmail(value);if(!validEmail(normalized)){setDraft(normalized);setNotice('Please check the email address, including the at sign and domain.');voice.speak('Please check that email address on screen, or say it again.');return}setEmail(normalized);append('user',normalized);advance(Q+3);return}
  if(step===Q+1){if(value.length<2||value.length>80){setNotice('Please enter a first name between 2 and 80 characters.');return}setName(value);append('user',value);advance(Q+2);return}
  const current=intakeQuestions[step];setAnswers(previous=>({...previous,[current.id]:value}));append('user',value);
  locked.current=true;setBusy(true);const token=++generation.current;
  const ack=await model.reply('intake',value,current.id);
  if(generation.current!==token)return;
  locked.current=false;setBusy(false);advance(step+1,ack||'');
 }
 function reset(){end();setStep(0);setAnswers({});setName('');setEmail('');setConsent(false);setLines([]);setDraft('');setNotice('Your application draft has been cleared.')}
 function openDraft(event:React.FormEvent){event.preventDefault();if(!consent||!validEmail(email)||!name.trim()){setNotice('Please check your name and email before opening the draft.');return}voice.stop();window.location.href=applicationMailto(answers,name,email);setNotice('Email draft requested. Send it from your email app to reach the team. No seat has been reserved.')}
 async function copy(){try{await navigator.clipboard.writeText(applicationText(answers,name,email));setNotice('Application copied. You can paste it into an email to ai@tradexlabs.io.')}catch{setNotice('Clipboard unavailable. Select and copy your details from the review below.')}}
 return <div className="voice-application">
  <div className="application-progress" aria-label="Application progress"><span>{step<Q?`${String(step+1).padStart(2,"0")} / ${String(Q).padStart(2,"0")}`:'REVIEW'} <i/>{step<Q?intakeQuestions[step].label:step<Q+3?'Contact details':'Your application'}</span><span>YOUR PACE. YOUR DECISION.</span><div style={{'--completion':`${Math.min(step/(Q+3),1)*100}%`} as React.CSSProperties}/></div>
  <VoiceConsole title="Let’s assess the fit." label="Automation access application" modeLabel={model.label} voice={voice} started={started} busy={busy} lines={lines} prompt={questionAt(step)} draft={draft} onDraft={setDraft} onAnswer={answer} onStart={start} onEnd={end} inputType={step===Q+2?'email':'text'} inputLabel={step===Q+2?'Your email address':step===Q+1?'Your first name':'Your answer'} canAnswer={step<Q+3}>
   {step<Q&&<div className="voice-answer-options" aria-label="Suggested answers">{intakeQuestions[step].options.map(option=><Button key={option} disabled={busy} onClick={()=>answer(option)}>{option}</Button>)}</div>}
   {step===Q&&<div className="voice-answer-options"><Button onClick={()=>answer('Yes')}>Yes, add contact details</Button><Button onClick={()=>answer('No')}>Keep my overview here</Button></div>}
   {step===Q-1&&<p className="voice-detail-note">Pricing and terms are on the membership section of this page and are confirmed by the team after your application. No payment is taken here.</p>}
  </VoiceConsole>
  {started&&step===Q+3&&<form className="application-review" onSubmit={openDraft}>
   <div className="application-review-heading"><div><p className="eyebrow">CHECK EVERY DETAIL</p><h3>Your workflow. In your words.</h3></div><span><Check size={14}/> Editable draft</span></div>
   <div className="application-review-grid">{intakeQuestions.map(q=><label key={q.id}>{q.label}<textarea aria-label={`Review ${q.label.toLowerCase()}`} maxLength={600} rows={2} value={answers[q.id]||''} onChange={e=>setAnswers(previous=>({...previous,[q.id]:e.target.value}))}/></label>)}</div>
   {consent?<><div className="application-contact-grid"><label>First name<input autoComplete="given-name" required maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label><label>Email address<input type="email" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></label></div><p className="voice-detail-note">You chose to include these details. Opening the draft prepares an email to ai@tradexlabs.io. You decide whether to send it.</p><div className="application-review-actions"><Button className="voice-primary" type="submit">Open application email <ArrowUpRight size={17}/></Button><Button type="button" onClick={copy}><Copy size={14}/>Copy application</Button></div></>:<Button className="voice-primary" type="button" onClick={()=>{setConsent(true);advance(Q+1)}}>Add contact details <ArrowUpRight size={16}/></Button>}
   {bookingUrl&&consent&&validEmail(email)&&name.trim()&&intakeQuestions.every(q=>answers[q.id]?.trim())&&<div className="application-booking"><h4>Ready for a fit conversation?</h4><p>Choose a time with the team. Booking is a request to assess suitability, not acceptance for automation access. Your application answers are not sent by this link.</p><a href={bookingUrl} target="_blank" rel="noopener noreferrer">Book my automation-fit call <ArrowUpRight size={16}/></a></div>}
   <Button className="voice-restart" type="button" onClick={reset}><RotateCcw size={13}/>Clear and start again</Button>
  </form>}
  {notice&&<p className="voice-feedback application-notice" role="status">{notice}</p>}
 </div>;
}
