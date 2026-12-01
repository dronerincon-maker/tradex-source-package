/* Export the versioned ElevenLabs prompt and client-tool schema without secrets. */
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
function load(file,overrides={}){const filename=path.join(root,file),mod=new Module(filename,module);mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));const inherited=mod.require.bind(mod);mod.require=name=>overrides[name]||inherited(name);mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,filename);return mod.exports}
const content=load('lib/voice-content.ts'),agent=load('lib/fit-agent.ts',{'./voice-content':content});
const output=path.join(root,'docs/elevenlabs');fs.mkdirSync(output,{recursive:true});
fs.writeFileSync(path.join(output,'system-prompt.txt'),agent.fitSystemPrompt+'\n');
fs.writeFileSync(path.join(output,'first-message.txt'),agent.fitFirstMessage+'\n');
fs.writeFileSync(path.join(output,'product-knowledge.txt'),agent.agentProductFacts+'\n');
fs.writeFileSync(path.join(output,'record-fit-answer.json'),JSON.stringify({tool_config:{type:'client',name:'record_fit_answer',description:'Record one faithful answer in the visitor’s local editable fit-assessment draft. No submission, contact collection, booking or approval.',expects_response:true,response_timeout_secs:5,parameters:{type:'object',required:['key','value'],properties:{key:{type:'string',description:'The qualification topic answered by the visitor.',enum:content.intakeQuestions.map(q=>q.id)},value:{type:'string',description:'A concise, faithful summary of the visitor’s answer, at most 600 characters. No email addresses, contact information or credentials.'}}}}},null,2)+'\n');
fs.writeFileSync(path.join(output,'advance-to-review.json'),JSON.stringify(agent.advanceToReviewTool,null,2)+'\n');
console.log('Exported ElevenLabs prompt, opening, knowledge and both client-tool schemas. No provider call made.');
