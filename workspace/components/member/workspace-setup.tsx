'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ShieldCheck } from 'lucide-react'
import { validateConfig, type Saved, type WorkspaceConfig } from './member-data'

type Props = {mode:'demo'|'personal';current:Saved;onComplete:(config:WorkspaceConfig)=>void}
export function WorkspaceSetup({mode,current,onComplete}:Props) {
  const [step,setStep]=useState(0)
  const [config,setConfig]=useState<WorkspaceConfig>({name:current.name,accountName:mode==='demo'?'':current.accountName,startingBalance:current.startingBalance,lossFloor:current.lossFloor,risk:current.risk})
  const [error,setError]=useState('')
  const [ack,setAck]=useState(false)
  const headingRef=useRef<HTMLHeadingElement>(null)
  useEffect(()=>{ headingRef.current?.focus() },[step])
  const allowance=config.startingBalance-config.lossFloor
  const update=(key:keyof WorkspaceConfig,value:string|number)=>{setConfig(d=>({...d,[key]:value}));setAck(false)}
  function advance(e:React.FormEvent) {
    e.preventDefault();setError('')
    if(step===0) { if(!config.name.trim()||!config.accountName.trim()) { setError('Add your name and an account label.');return } setStep(1);return }
    const problem=validateConfig(config)
    if(problem) {setError(problem);return}
    if(step===1) {setStep(2);return}
    if(!ack) {setError('Confirm that you have checked the account rules.');return}
    try {onComplete(config)} catch {setError('The existing personal workspace could not be loaded. Your stored data has been preserved.')}
  }
  return <><div className="tx-eyebrow">YOUR OPERATING SYSTEM · SETUP {step+1} OF 3</div><div className="tx-setup-steps" aria-label={`Step ${step+1} of 3`}>{['Workspace','Account rules','Review'].map((label,i)=><span key={label} className={step>=i?'active':''}>{i<step?<Check size={12}/>:i+1} {label}</span>)}</div><h2 id="setup-step-heading" tabIndex={-1} ref={headingRef}>{['Make the workspace yours.','Define the boundaries first.','Your process starts here.'][step]}</h2><p>{['Create a separate personal journal. Your sample workspace stays available in Settings.','Enter a manually verified static floor. This model does not support trailing drawdown rules.','Check your starting rules before opening the journal.'][step]}</p><form className="tx-form-fields" onSubmit={advance}>
    {step===0&&<><label>Your name<input autoComplete="given-name" value={config.name} onChange={e=>update('name',e.target.value)} required maxLength={30}/></label><label>Account label<input placeholder="Example: Practice account · 50K" value={config.accountName} onChange={e=>update('accountName',e.target.value)} required maxLength={60}/></label><div className="tx-note">This sets up a local workspace. It does not create a login or connect a brokerage account.</div></>}
    {step===1&&<><div className="tx-setup-preview"><div><span>Starting loss allowance</span><strong>{allowance>0?`$${allowance.toLocaleString()}`:'—'}</strong></div><div><span>Planned full-stop losses</span><strong>{allowance>0&&config.risk>0?Math.floor(allowance/config.risk):'—'}</strong></div><p>Allowance equals starting balance minus your static loss floor. This preview excludes commission and slippage.</p></div><label>Starting balance ($)<input type="number" min="1000" max="10000000" value={config.startingBalance} onChange={e=>update('startingBalance',Number(e.target.value))} required/></label><label>Static loss floor ($)<input type="number" min="0" max={config.startingBalance-1} value={config.lossFloor} onChange={e=>update('lossFloor',Number(e.target.value))} required/></label><label>Planned risk per trade ($)<input type="number" min="1" max={config.startingBalance-config.lossFloor} value={config.risk} onChange={e=>update('risk',Number(e.target.value))} required/></label></>}
    {step===2&&<><div className="tx-setup-summary"><ShieldCheck size={28}/><strong>{config.accountName}</strong><dl><div><dt>Starting balance</dt><dd>${config.startingBalance.toLocaleString()}</dd></div><div><dt>Static loss floor</dt><dd>${config.lossFloor.toLocaleString()}</dd></div><div><dt>Starting loss allowance</dt><dd>${(config.startingBalance-config.lossFloor).toLocaleString()}</dd></div><div><dt>Planned risk per trade</dt><dd>${config.risk.toLocaleString()}</dd></div></dl></div><label className="tx-checkbox-label"><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)} required/> I checked these rules. Additional costs and firm-specific rules may change my available risk.</label><p className="tx-preview-note">Existing personal trades are preserved. Changing the starting balance recalculates journal equity.</p></>}
    {error&&<p className="negative" role="alert">{error}</p>}<div className="tx-setup-actions">{step>0&&<button type="button" className="tx-button" onClick={()=>{setStep(s=>s-1);setError('')}}><ArrowLeft size={14}/> Back</button>}<button className="tx-button primary">{step===2?'Open my workspace':'Continue'}<ArrowRight size={14}/></button></div></form></>
}
