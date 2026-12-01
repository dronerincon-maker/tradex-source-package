'use client';

import {useEffect,useRef,useState} from 'react';

type RecognitionResult = {isFinal:boolean;0:{transcript:string}};
type Recognition = {
 lang:string;continuous:boolean;interimResults:boolean;
 onresult:((event:{resultIndex:number;results:ArrayLike<RecognitionResult>})=>void)|null;
 onerror:((event:{error:string})=>void)|null;onend:(()=>void)|null;onstart:(()=>void)|null;
 start:()=>void;stop:()=>void;abort:()=>void;
};
type VoiceWindow = Window & {SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition};
export type VoiceState = 'idle'|'permission'|'listening'|'speaking';

/** Speech is opt-in, stops on hide/unmount, and never keeps a MediaStream open. */
export function useBrowserVoice(onAnswer:(text:string)=>void){
 const [state,setState]=useState<VoiceState>('idle'),[enabled,setEnabled]=useState(false),[supported,setSupported]=useState(false),[error,setError]=useState(''),[interim,setInterim]=useState('');
 const recognition=useRef<Recognition|null>(null),answer=useRef(onAnswer),active=useRef(false),micAllowed=useRef(false),mounted=useRef(true),version=useRef(0),speech=useRef<SpeechSynthesisUtterance|null>(null);
 answer.current=onAnswer;
 function interrupt(){
  version.current++;const rec=recognition.current;recognition.current=null;
  if(rec){rec.onresult=null;rec.onend=null;rec.onerror=null;rec.onstart=null;rec.abort()}
  if(speech.current&&'speechSynthesis' in window){speech.current.onend=null;speech.current.onerror=null;window.speechSynthesis.cancel();speech.current=null}
  if(mounted.current){setState('idle');setInterim('')}
 }
 function stop(){active.current=false;interrupt();if(mounted.current)setEnabled(false)}
 useEffect(()=>{
  mounted.current=true;const w=window as VoiceWindow;setSupported(Boolean(w.SpeechRecognition||w.webkitSpeechRecognition));
  const hide=()=>{if(document.hidden)stop()};document.addEventListener('visibilitychange',hide);
  return()=>{mounted.current=false;stop();document.removeEventListener('visibilitychange',hide)};
 // The lifecycle reads mutable refs, not render-time session state.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[]);
 function listen(){
  interrupt();if(!active.current||!mounted.current)return;
  const w=window as VoiceWindow,Constructor=w.SpeechRecognition||w.webkitSpeechRecognition;
  if(!Constructor){setError('Microphone transcription is unavailable here. You can type every answer.');return}
  const rec=new Constructor();recognition.current=rec;let finalized=false;
  rec.lang='en-US';rec.continuous=false;rec.interimResults=true;
  rec.onstart=()=>{if(recognition.current===rec){micAllowed.current=true;setState('listening');setError('')}};
  rec.onresult=event=>{
   if(recognition.current!==rec||finalized)return;
   let final='',partial='';
   for(let i=event.resultIndex;i<event.results.length;i++){const result=event.results[i];if(result.isFinal)final+=result[0].transcript;else partial+=result[0].transcript}
   setInterim(partial);
   if(final.trim()){finalized=true;interrupt();answer.current(final.trim())}
  };
  rec.onerror=event=>{
   if(recognition.current!==rec)return;
   if(event.error==='not-allowed'||event.error==='service-not-allowed')micAllowed.current=false;
   const message=event.error==='not-allowed'||event.error==='service-not-allowed'?'Microphone access was not allowed. Continue by text, or enable microphone access in your browser.':event.error==='no-speech'?'No speech detected. Tap the microphone to try again, or type your answer.':'Voice input is unavailable. Tap the microphone to retry, or continue by text.';
   setError(message);interrupt();
  };
  rec.onend=()=>{if(recognition.current===rec){recognition.current=null;setState('idle');setInterim('')}};
  try{setState('listening');rec.start()}catch{interrupt();setError('Voice input could not start. You can continue by text.')}
 }
 function speak(text:string,thenListen=true){
  interrupt();if(!active.current||!mounted.current)return;
  if(!('speechSynthesis' in window)){setError('Spoken prompts are unavailable here. The question is shown on screen.');return}
  const currentVersion=version.current,utterance=new SpeechSynthesisUtterance(text);speech.current=utterance;
  utterance.lang='en-US';utterance.rate=.96;
  const voices=window.speechSynthesis.getVoices();const preferred=voices.find(v=>v.lang==='en-US'&&v.localService)||voices.find(v=>v.lang==='en-US');if(preferred)utterance.voice=preferred;
  utterance.onend=()=>{if(version.current!==currentVersion||!mounted.current)return;speech.current=null;setState('idle');if(thenListen&&active.current&&micAllowed.current)listen()};
  utterance.onerror=()=>{if(version.current===currentVersion&&mounted.current){speech.current=null;setState('idle');setError('Audio playback was interrupted. Read the prompt or tap Replay.')}};
  setState('speaking');window.speechSynthesis.speak(utterance);
 }
 async function enable(text:string,thenListen=true){
  // A new console takes ownership so two assistants cannot listen simultaneously.
  window.dispatchEvent(new Event('tradex-voice-takeover'));active.current=true;setEnabled(true);setError('');
  const w=window as VoiceWindow,hasMic=Boolean(w.SpeechRecognition||w.webkitSpeechRecognition);micAllowed.current=hasMic;
  if(hasMic&&navigator.mediaDevices?.getUserMedia){
   const token=++version.current;setState('permission');
   try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});stream.getTracks().forEach(track=>track.stop());if(!mounted.current||!active.current||version.current!==token)return}
   catch{micAllowed.current=false;if(mounted.current){setError('Microphone access was not allowed. You can listen to prompts and type your answers.');setState('idle')}speak(text,false);return}
  }else if(!hasMic)setError('Microphone transcription is unavailable here. You can listen to prompts and type your answers.');
  speak(text,thenListen&&hasMic);
 }
 useEffect(()=>{const release=()=>stop();window.addEventListener('tradex-voice-takeover',release);return()=>window.removeEventListener('tradex-voice-takeover',release)},[]);
 return {state,enabled,supported,error,interim,enable,speak,listen,interrupt,stop,clearError:()=>setError('')};
}
