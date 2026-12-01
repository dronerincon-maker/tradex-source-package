import {intakeQuestions,voiceKnowledge} from '@/lib/voice-content';

export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=30;
const requests=new Map<string,{count:number;expires:number}>();
const headers={'Cache-Control':'no-store'};
function modelEndpoint(){
 const configured=process.env.VOICE_MODEL_BASE_URL;if(!configured)return null;
 try{const url=new URL(configured);const local=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
  if(url.username||url.password||url.search||url.hash)return null;
  if(url.protocol!=='https:'&&!(process.env.NODE_ENV!=='production'&&local&&url.protocol==='http:'))return null;
  return `${url.href.replace(/\/$/,'')}/chat/completions`;
 }catch{return null}
}
export async function GET(){return Response.json({configured:Boolean(modelEndpoint()),mode:modelEndpoint()?'model':'guided'},{headers})}
async function readBody(request:Request){
 const reader=request.body?.getReader();if(!reader)throw new Error('body');let length=0;const chunks:Uint8Array[]=[];
 try{while(true){const {value,done}=await reader.read();if(done)break;length+=value.byteLength;if(length>12000){await reader.cancel();throw new Error('size')}chunks.push(value)}}finally{reader.releaseLock()}
 const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}return JSON.parse(new TextDecoder().decode(bytes)) as Record<string,unknown>;
}
export async function POST(request:Request){
 const endpoint=modelEndpoint();if(!endpoint)return Response.json({error:'model_unavailable'},{status:503,headers});
 const origin=request.headers.get('origin');
 if(origin){try{if(new URL(origin).host!==new URL(request.url).host)return Response.json({error:'origin'},{status:403,headers})}catch{return Response.json({error:'origin'},{status:403,headers})}}
 const now=Date.now(),key=request.headers.get('x-vercel-forwarded-for')||request.headers.get('x-forwarded-for')||'local';
 for(const [ip,entry] of requests)if(entry.expires<now)requests.delete(ip);
 if(requests.size>=500)requests.delete(requests.keys().next().value!);
 const bucket=requests.get(key)||{count:0,expires:now+60000};bucket.count++;requests.set(key,bucket);
 if(bucket.count>12)return Response.json({error:'rate_limited'},{status:429,headers:{...headers,'Retry-After':'60'}});
 let body:Record<string,unknown>;try{body=await readBody(request)}catch{return Response.json({error:'invalid_body'},{status:400,headers})}
 const {mode,message,step}=body;
 if((mode!=='intake'&&mode!=='oracle')||typeof message!=='string'||message.trim().length<2||message.length>1500)return Response.json({error:'invalid_message'},{status:400,headers});
 const question=intakeQuestions.find(q=>q.id===step);
 if(mode==='intake'&&!question)return Response.json({error:'invalid_step'},{status:400,headers});
 // Contact details are handled only in the local application review, never by this endpoint.
 if(mode==='intake'&&/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(message))return Response.json({error:'contact_in_workflow'},{status:400,headers});
 const history=Array.isArray(body.history)?body.history.slice(-6).filter((item):item is {role:'user'|'assistant';content:string}=>Boolean(item&&typeof item==='object'&&(item.role==='user'||item.role==='assistant')&&typeof item.content==='string'&&item.content.length<=1500)):[];
 const instruction=mode==='intake'?`You are the TradeX Fit Concierge. The application asks one fixed question at a time. The current question was: ${question!.question}. Briefly acknowledge the visitor's answer in one sentence, at most 35 words. Do not ask another question or decide eligibility. The application controls the next question, consent, contact review and email draft. Do not repeat pricing unless this is the budget step. Do not sell or pressure.`:'You are Prop Oracle, the TradeXLabs information assistant. Answer the question in at most 100 words using only the supplied product context. If the context does not answer it, say that and refer to the team or current official firm rules. No personalized trading advice. No tools, booking, payments, account access, browsing, or order execution are available.';
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),18000);const abort=()=>controller.abort();request.signal.addEventListener('abort',abort,{once:true});
 try{
  const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',...(process.env.VOICE_MODEL_API_KEY?{Authorization:`Bearer ${process.env.VOICE_MODEL_API_KEY}`}:{})},body:JSON.stringify({model:process.env.VOICE_MODEL_ID||'tradex-concierge',messages:[{role:'system',content:`${instruction}\n\nProduct context:\n${voiceKnowledge}`},...(mode==='oracle'?history:[]),{role:'user',content:message.trim()}],temperature:.2,max_tokens:mode==='intake'?120:350,stream:false}),signal:controller.signal,redirect:'error',cache:'no-store'});
  if(!response.ok)throw new Error('provider');
  const data=await response.json();const reply=data?.choices?.[0]?.message?.content;
  if(typeof reply!=='string'||!reply.trim())throw new Error('empty');
  const visibleReply=reply.replace(/<think>[\s\S]*?<\/think>/g,'').replace(/[—–]/g,',').trim().slice(0,1800);
  if(!visibleReply)throw new Error('empty');
  return Response.json({reply:visibleReply,mode:'model'},{headers});
 }catch{return Response.json({error:'model_unavailable'},{status:502,headers})}
 finally{clearTimeout(timeout);request.signal.removeEventListener('abort',abort)}
}
