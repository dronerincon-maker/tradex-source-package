/** Server-only transport. Portable to another Next app; inject its authenticated user identity. */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
export function isLocalRequest(request:Request):boolean{
  if(process.env.NODE_ENV==='production'||process.env.QUANT_LOCAL_ENABLED!=='1')return false
  try{
    const host=new URL(`http://${request.headers.get('host')}`),url=new URL(request.url)
    return ['localhost','127.0.0.1','[::1]'].includes(host.hostname)&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&host.port===url.port
  }catch{return false}
}
export async function quantGateway(request:Request,identity:string|null){
  const local=isLocalRequest(request)
  const origin=request.headers.get('origin')
  const host=request.headers.get('host')
  if(request.method!=='GET'){
    try{if(!origin||new URL(origin).host!==host)return json({error:'Open this action from the same workspace.'},403)}catch{return json({error:'Invalid request origin.'},403)}
  }
  if(!local&&!identity)return json({available:false,error:'Local research is ready on your computer. Hosted execution requires a connected, authenticated worker.'},request.method==='GET'?200:503)
  const remote=process.env.QUANT_WORKER_URL
  if(!local&&(!remote||!remote.startsWith('https://')||!process.env.QUANT_WORKER_TOKEN))return json({available:false,error:'Hosted quant worker is not configured.'},request.method==='GET'?200:503)
  // Production access is explicit until the host app supplies its membership/quota policy.
  if(!local&&!process.env.QUANT_ALLOWED_USER_IDS?.split(',').includes(identity!))return json({available:false,error:'Quant execution is not enabled for this account.'},403)
  const url=new URL(request.url),id=url.searchParams.get('id')
  if(id&&!/^[a-f0-9-]{36}$/.test(id))return json({error:'Invalid job ID.'},400)
  if(request.method==='DELETE'&&!id)return json({error:'Select a research job.'},400)
  try{
    const token=local?(await readFile(path.resolve(process.cwd(),'../integrations/quant-engine/.runtime/worker.token'),'utf8')).trim():process.env.QUANT_WORKER_TOKEN!
    let body:string|undefined
    if(request.method==='POST'){
      const reader=request.body?.getReader();const chunks:Uint8Array[]=[];let size=0
      if(reader){while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>2000000){await reader.cancel();return json({error:'Upload is too large.'},413)}chunks.push(value)}}
      body=Buffer.concat(chunks).toString('utf8');JSON.parse(body)
    }
    const suffix=id?`/v1/jobs/${id}`:request.method==='GET'?'/v1/status':'/v1/jobs'
    const upstream=await fetch(`${local?'http://127.0.0.1:8766':remote!.replace(/\/$/,'')}${suffix}`,{method:request.method,headers:{Authorization:`Bearer ${token}`,'X-Quant-Owner':local?'local-desktop':identity!,'Content-Type':'application/json'},body,cache:'no-store',signal:AbortSignal.timeout(12000)})
    const data=await upstream.json()
    if(data.detail&&!data.error)data.error=typeof data.detail==='string'?data.detail:'Check your strategy settings.'
    return json(data,upstream.status)
  }catch{return json({available:false,error:local?'Start the quant worker, then refresh the connection.':'The quant worker is unavailable. Try again shortly.'},request.method==='GET'?200:503)}
}
