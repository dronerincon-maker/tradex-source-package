/**
 * Sync the Alex agent on ElevenLabs from the exported files in docs/elevenlabs/.
 *
 *   node scripts/export-fit-agent.cjs            # regenerate the exports from lib/ first
 *   node scripts/sync-elevenlabs-agent.mjs       # dry run: prints the plan, makes no changes
 *   node scripts/sync-elevenlabs-agent.mjs --apply
 *
 * Environment (never in source, never in chat):
 *   ELEVENLABS_API_KEY   restricted key: Agents read/write, Tools read/write
 *   ELEVENLABS_AGENT_ID  defaults to the published Alex agent
 *   ELEVENLABS_BRANCH_ID defaults to that agent's Main branch
 *
 * What --apply does, in order:
 *   1. Tools: ensures record_fit_answer and advance_to_review exist (created by name if missing,
 *      updated in place otherwise).
 *   2. Agent: commits a new version on the branch with the exported prompt, first message and the
 *      two tool ids. Every other setting (voice, LLM, limits, auth, privacy) is left as configured.
 *   3. Procedures: deletes every procedure on the branch (including the unnamed one that matches
 *      every turn) and recreates exactly the set in docs/elevenlabs/procedures/procedures.json.
 *   The sync refuses to run if any agent text contains a price figure: pricing is never revealed
 *   on the fit call.
 *   4. Reads the agent back and prints what is live.
 *
 * The key is never printed. Provider error bodies are printed only with --verbose.
 */
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dir=path.join(root,'docs/elevenlabs');
const args=new Set(process.argv.slice(2));
const apply=args.has('--apply'),verbose=args.has('--verbose');
const key=process.env.ELEVENLABS_API_KEY||'';
const agentId=process.env.ELEVENLABS_AGENT_ID||'agent_8901m20na1ykedva5sgy7jsvekvn';
const branchId=process.env.ELEVENLABS_BRANCH_ID||'agtbrch_2401m20na1ymet190qf8ytp3zege';
const base='https://api.elevenlabs.io/v1/convai';

const text=async f=>(await readFile(path.join(dir,f),'utf8')).replace(/\s+$/,'');
const json=async f=>JSON.parse(await readFile(path.join(dir,f),'utf8'));

async function api(method,route,body){
 const response=await fetch(`${base}/${route}`,{method,headers:{'xi-api-key':key,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(30000),redirect:'error'});
 if(!response.ok){const detail=verbose?` ${await response.text().catch(()=>'')}`:'';throw new Error(`ElevenLabs returned HTTP ${response.status} for ${method} ${route}.${detail}`)}
 const raw=await response.text();return raw?JSON.parse(raw):{};
}

// Local inputs
const prompt=await text('system-prompt.txt');
const firstMessage=await text('first-message.txt');
const tools=[await json('record-fit-answer.json'),await json('advance-to-review.json')];
const manifest=await json('procedures/procedures.json');
const procedures=await Promise.all(manifest.procedures.map(async p=>({name:p.name,type:p.type||'free_form',trigger:p.trigger,content:await text(`procedures/${p.file}`)})));

// Sanity checks that catch the two failures this agent actually had
const problems=[];
if(prompt.length<1500)problems.push('system prompt is suspiciously short');
if(!/advance_to_review/.test(prompt))problems.push('prompt does not mention advance_to_review');
for(const p of procedures){
 if(!p.name.trim())problems.push('a procedure has an empty name');
 if(!p.trigger?.trim())problems.push(`procedure "${p.name}" has no trigger (it would match every turn)`);
 if(!p.content.trim())problems.push(`procedure "${p.name}" has no content`);
 if(p.content.length>50000)problems.push(`procedure "${p.name}" exceeds 50,000 characters`);
}
const agentText=prompt+firstMessage+procedures.map(p=>p.content+p.trigger).join('');
if(/—/.test(agentText))problems.push('em dash found in agent text');
if(/\$\s?\d|\d\s?(?:percent|%)\s?off|\b(?:4,?788|4,?069|399)\b/i.test(agentText))problems.push('a price, total or discount figure is in the agent text; pricing is never revealed on the fit call');
if(problems.length){console.error('Refusing to sync:\n - '+problems.join('\n - '));process.exit(1)}

console.log(`Agent ${agentId} on branch ${branchId}`);
console.log(`Prompt ${prompt.length} chars, first message ${firstMessage.length} chars, ${tools.length} client tools, ${procedures.length} procedures:`);
for(const p of procedures)console.log(`  - ${p.name} (${p.content.length} chars) when: ${p.trigger}`);

if(!apply){
 console.log(key?'\nDry run. Add --apply to write these to the live agent.':'\nDry run. ELEVENLABS_API_KEY is not set; add it to your environment and rerun with --apply.');
 process.exit(0);
}
if(!key){console.error('ELEVENLABS_API_KEY is not set.');process.exit(1)}

try{
 // 1. Tools
 const existing=(await api('GET','tools')).tools||[];
 const toolIds=[];
 for(const tool of tools){
  const name=tool.tool_config.name;
  const found=existing.find(t=>t.tool_config?.name===name);
  if(found){await api('PATCH',`tools/${found.id}`,tool);toolIds.push(found.id);console.log(`tool ${name}: updated ${found.id}`)}
  else{const created=await api('POST','tools',tool);if(typeof created.id!=='string')throw new Error(`No id returned creating tool ${name}.`);toolIds.push(created.id);console.log(`tool ${name}: created ${created.id}`)}
 }

 // 2. Agent version on the branch. Only the fields we own are sent; the rest stays as configured.
 await api('PATCH',`agents/${agentId}?branch_id=${encodeURIComponent(branchId)}`,{conversation_config:{agent:{first_message:firstMessage,prompt:{prompt,tool_ids:toolIds}}}});
 console.log('agent: prompt, first message and tool ids committed');

 // 3. Procedures: wipe and recreate. Delete first so an unnamed, trigger-less procedure never survives.
 const current=(await api('GET',`agents/${agentId}/branches/${branchId}/procedures`)).procedures||[];
 for(const p of current){await api('DELETE',`agents/${agentId}/branches/${branchId}/procedures/${p.procedure_id}`);console.log(`procedure removed: ${p.name||'(unnamed)'} ${p.procedure_id}`)}
 for(const p of procedures){const created=await api('POST',`agents/${agentId}/branches/${branchId}/procedures`,{name:p.name,type:p.type,trigger:p.trigger,content:p.content});console.log(`procedure created: ${p.name} ${created.procedure_id||''}`)}

 // 4. Read back
 const live=await api('GET',`agents/${agentId}?branch_id=${encodeURIComponent(branchId)}`);
 const a=live.conversation_config?.agent||{};
 const after=(await api('GET',`agents/${agentId}/branches/${branchId}/procedures`)).procedures||[];
 console.log(`\nLive: "${live.name}" | prompt ${a.prompt?.prompt?.length||0} chars | first message ${a.first_message?.length||0} chars | tool_ids ${JSON.stringify(a.prompt?.tool_ids||[])}`);
 console.log(`Procedures on branch: ${after.map(p=>`${p.name||'(unnamed)'}${p.has_draft?' [draft]':''}`).join(' | ')||'none'}`);
 if(after.some(p=>!p.name||!p.trigger))console.warn('WARNING: a procedure without a name or trigger is still on the branch. Remove it in the dashboard.');
 console.log('Open the agent in the dashboard, confirm the version is the published one, and run a test conversation.');
}catch(error){console.error(error.message);process.exitCode=1}
