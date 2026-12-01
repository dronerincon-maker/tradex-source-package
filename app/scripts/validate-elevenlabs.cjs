/* Focused contract checks. No provider request or microphone is opened. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
function load(file,overrides={}){const filename=path.join(root,file),mod=new Module(filename,module);mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));const inherited=mod.require.bind(mod);mod.require=name=>overrides[name]||inherited(name);mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,filename);return mod.exports}
const content=load('lib/voice-content.ts'),fit=load('lib/fit-agent.ts',{'./voice-content':content}),route=load('app/api/elevenlabs/session/route.ts');
const originalFetch=global.fetch,savedKey=process.env.ELEVENLABS_API_KEY,savedId=process.env.ELEVENLABS_AGENT_ID;
const req=(body,headers={})=>new Request('https://tradex.test/api/elevenlabs/session',{method:'POST',headers:{origin:'https://tradex.test','Content-Type':'application/json',...headers},body:typeof body==='string'?body:JSON.stringify(body)});
(async()=>{
 assert.equal(fit.validatedFitAnswer({key:'email',value:'test@example.com'}),null);
 assert.equal(fit.validatedFitAnswer({key:'workflow',value:'test@example.com'}),null);
 assert.equal(fit.validatedFitAnswer({key:'workflow',value:'a'.repeat(601)}),null);
 assert.deepEqual(fit.validatedFitAnswer({key:'workflow',value:'  In evaluation  '}),{key:'workflow',value:'In evaluation'});
 assert.equal(fit.fitComplete({workflow:'Evaluation'}),false);
 assert.equal(fit.fitComplete(Object.fromEntries(content.intakeQuestions.map(q=>[q.id,'Answered']))),true);
 delete process.env.ELEVENLABS_API_KEY;delete process.env.ELEVENLABS_AGENT_ID;
 assert.deepEqual(await(await route.GET()).json(),{configured:false});
 assert.equal((await route.POST(req({consent:true}))).status,503);
 process.env.ELEVENLABS_API_KEY='not-a-real-key';process.env.ELEVENLABS_AGENT_ID='test-agent';
 let calls=0;
 global.fetch=async(url,opts)=>{calls++;assert.equal(url.origin,'https://api.elevenlabs.io');assert.equal(url.searchParams.get('agent_id'),'test-agent');assert.equal(opts.headers['xi-api-key'],'not-a-real-key');return Response.json({signed_url:'wss://api.elevenlabs.io/example'})};
 assert.equal((await route.POST(req({consent:true},{origin:'https://bad.test'}))).status,403);
 assert.equal((await route.POST(req({consent:false}))).status,400);
 assert.equal((await route.POST(req('x'.repeat(257)))).status,400);
 assert.equal((await route.POST(req({consent:true},{'content-length':'257'}))).status,413);
 assert.equal(calls,0);
 const good=await route.POST(req({consent:true},{'x-forwarded-for':'good'}));assert.equal(good.status,200);assert.deepEqual(await good.json(),{signedUrl:'wss://api.elevenlabs.io/example'});
 global.fetch=async()=>Response.json({signed_url:'https://unexpected.test'});assert.equal((await route.POST(req({consent:true},{'x-forwarded-for':'bad-url'}))).status,502);
 global.fetch=async()=>{throw new Error('secret-provider-error')};const failed=await route.POST(req({consent:true},{'x-forwarded-for':'fail'}));assert.deepEqual(await failed.json(),{error:'provider_unavailable'});
 for(let i=0;i<4;i++)await route.POST(req({consent:true},{'x-forwarded-for':'limited'}));
 assert.equal((await route.POST(req({consent:true},{'x-forwarded-for':'limited'}))).status,429);
 console.log('PASS: local draft tool validation, completion, secret isolation, consent/origin/body limits, provider errors and session throttling.');
})().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>{global.fetch=originalFetch;if(savedKey===undefined)delete process.env.ELEVENLABS_API_KEY;else process.env.ELEVENLABS_API_KEY=savedKey;if(savedId===undefined)delete process.env.ELEVENLABS_AGENT_ID;else process.env.ELEVENLABS_AGENT_ID=savedId});
