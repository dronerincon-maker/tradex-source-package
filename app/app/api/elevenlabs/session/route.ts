export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=20;
const headers={'Cache-Control':'no-store'};
const attempts=new Map<string,{count:number;until:number}>();
function configured(){return Boolean(process.env.ELEVENLABS_AGENT_ID&&process.env.ELEVENLABS_API_KEY)}
export async function GET(){return Response.json({configured:configured()},{headers})}

// The provider key never reaches the browser. Sessions are minted only on explicit start.
export async function POST(request:Request){
 const origin=request.headers.get('origin');
 if(!origin||new URL(origin).host!==(request.headers.get('host')||new URL(request.url).host))return Response.json({error:'origin'},{status:403,headers});
 if(!configured())return Response.json({error:'not_configured'},{status:503,headers});
 if(Number(request.headers.get('content-length')||0)>256)return Response.json({error:'body_too_large'},{status:413,headers});
 let body:unknown;
 try{const reader=request.body?.getReader();if(!reader)throw 0;let size=0,text='';const decoder=new TextDecoder();try{while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>256){await reader.cancel();throw 0}text+=decoder.decode(value,{stream:true})}}finally{reader.releaseLock()}body=JSON.parse(text)}catch{return Response.json({error:'invalid_body'},{status:400,headers})}
 if(!body||typeof body!=='object'||!('consent' in body)||body.consent!==true)return Response.json({error:'consent_required'},{status:400,headers});
 const now=Date.now();for(const [key,bucket] of attempts)if(bucket.until<now)attempts.delete(key);
 if(attempts.size>1000)attempts.delete(attempts.keys().next().value!);
 const key=request.headers.get('x-vercel-forwarded-for')||request.headers.get('x-forwarded-for')||'local';
 const bucket=attempts.get(key)||{count:0,until:now+600000};
 if(bucket.count>=4)return Response.json({error:'rate_limited'},{status:429,headers:{...headers,'Retry-After':'600'}});
 bucket.count++;attempts.set(key,bucket);
 try{
  const url=new URL('https://api.elevenlabs.io/v1/convai/conversation/get-signed-url');url.searchParams.set('agent_id',process.env.ELEVENLABS_AGENT_ID!);
  const response=await fetch(url,{headers:{'xi-api-key':process.env.ELEVENLABS_API_KEY!},signal:AbortSignal.timeout(12000),cache:'no-store',redirect:'error'});
  if(!response.ok)throw 0;
  const data=await response.json();if(typeof data.signed_url!=='string'||!data.signed_url.startsWith('wss://'))throw 0;
  return Response.json({signedUrl:data.signed_url},{headers});
 }catch{return Response.json({error:'provider_unavailable'},{status:502,headers})}
}
