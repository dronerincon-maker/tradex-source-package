/** Run after setting a restricted ELEVENLABS_API_KEY in your environment.
 * This creates a private agent and a client-only draft tool. It never prints the key.
 * Resumable IDs prevent a retry from creating duplicate resources.
 */
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dir=path.join(root,'docs/elevenlabs');
const statePath=path.join(dir,'provisioned-agent.json');
const key=process.env.ELEVENLABS_API_KEY;
if(!key){console.error('Set ELEVENLABS_API_KEY privately in your environment first. Do not put it in this file or paste it into chat.');process.exit(1)}
let state={};try{state=JSON.parse(await readFile(statePath,'utf8'))}catch{}
async function save(){await writeFile(statePath,JSON.stringify(state,null,2)+'\n')}
async function api(route,body){
 const response=await fetch(`https://api.elevenlabs.io/v1/convai/${route}`,{method:'POST',headers:{'xi-api-key':key,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(30000),redirect:'error'});
 if(!response.ok)throw new Error(`ElevenLabs returned HTTP ${response.status} for ${route}. Review the account permissions/configuration. No secret or provider response has been logged.`);
 return response.json();
}
try{
 if(state.agentId){console.log(`Agent already created: ${state.agentId}. Inspect it in ElevenLabs before changing configuration.`);process.exit(0)}
 if(!state.toolId){const tool=await api('tools',JSON.parse(await readFile(path.join(dir,'record-fit-answer.json'),'utf8')));if(typeof tool.id!=='string')throw new Error('No tool ID returned.');state.toolId=tool.id;await save()}
 const payload={name:'TradeXLabs | Alex | Founder Fit Specialist',conversation_config:{agent:{language:'en',first_message:(await readFile(path.join(dir,'first-message.txt'),'utf8')).trim(),prompt:{prompt:await readFile(path.join(dir,'system-prompt.txt'),'utf8'),temperature:.45,max_tokens:220,tool_ids:[state.toolId]}},tts:{voice_id:process.env.ELEVENLABS_VOICE_ID||'JBFqnCBsd6RMkjVDRZzb',model_id:'eleven_turbo_v2_5',stability:.45,similarity_boost:.75},turn:{turn_timeout:10},conversation:{max_duration_seconds:420,client_events:['audio','interruption','user_transcript','agent_response','agent_response_correction','client_tool_call']}},platform_settings:{auth:{enable_auth:true},privacy:{record_voice:false,retention_days:7,delete_transcript_and_pii:true,delete_audio:true},call_limits:{agent_concurrency_limit:2,daily_limit:20}}};
 const agent=await api('agents/create',payload);if(typeof agent.agent_id!=='string')throw new Error('No agent ID returned.');state.agentId=agent.agent_id;state.createdAt=new Date().toISOString();await save();
 console.log(`Created private agent: ${state.agentId}. Set ELEVENLABS_AGENT_ID on Vercel, configure a session-only API key there, then validate a test conversation before launch.`);
}catch(error){console.error(error.message);process.exitCode=1}
