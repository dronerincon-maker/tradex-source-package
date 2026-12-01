'use client';

import {useState,type RefObject} from 'react';
import {Activity,ArrowUpRight,BatteryFull,ChartNoAxesCombined,LayoutDashboard,Server,Shield,Signal,Wifi} from 'lucide-react';
import {Button} from './button';


export function MobileTerminal({videoRef,onOpenResearch}:{videoRef:RefObject<HTMLVideoElement|null>;onOpenResearch?:()=>void}){
 const [panel,setPanel]=useState<'overview'|'research'|'risk'>('overview');
 return <div className="phone-product" aria-label="TradeXLabs iPhone app concept with supplied historical research">
  <img className="phone-product-poster" src="/assets/mobile-intact-poster.jpg" alt=""/>
  <video ref={videoRef} className="phone-product-video" muted playsInline preload="metadata" poster="/assets/mobile-intact-poster.jpg" src="/assets/mobile-intact.mp4" aria-hidden="true"/>
  <div className="mobile-terminal">
   <div className="mobile-os-status" aria-hidden="true"><span>9:41</span><i className="mobile-island"/><span><Signal/><Wifi/><BatteryFull/></span></div>
   <header className="mobile-brand"><span className="mobile-brand-x">X</span><span>TradeXLabs<small>FOUNDER PRO</small></span><span className="mobile-preview-label">PREVIEW</span></header>
   <div className="mobile-content" data-lenis-prevent>
    {panel==='research'?<>
     <div className="mobile-title-row"><div><p>YOUR RESEARCH WORKSPACE</p><h3>One complete record.</h3></div><Activity aria-hidden="true"/></div>
     <div className="mobile-info-card"><ChartNoAxesCombined/><h4>Inspect before you enable.</h4><p>Compare ORB and PIVOTS, inspect every historical trade, and stress-test sequences in the desktop workspace.</p></div>
     <div className="mobile-info-card"><Shield/><h4>Risk behind the result.</h4><p>Full drawdowns, commission assumptions, source downloads and a separate paper-log inspector.</p></div>
     <a className="mobile-source-link" href="#backtests" onClick={event=>{if(onOpenResearch){event.preventDefault();event.stopPropagation();onOpenResearch()}}}>Open the research workspace <ArrowUpRight size={12}/></a>
     <p className="mobile-data-note">Historical tests and resampling are hypothetical, not live account results.</p>
    </>:panel==='overview'?<>
     <div className="mobile-title-row"><div><p>YOUR EXECUTION WORKSPACE</p><h3>Your rules. In control.</h3></div><LayoutDashboard aria-hidden="true"/></div>
     <div className="mobile-setup-counts"><div><strong>02</strong><span>Engine families</span></div><div><strong>04</strong><span>Algorithms</span></div></div>
     <div className="mobile-info-card"><ChartNoAxesCombined/><h4>ORB + PIVOTS</h4><p>Four algorithms. Defined entries and exits.</p></div>
     <div className="mobile-info-card"><Server/><h4>Managed Windows server</h4><p>Server maintenance, handled.</p></div>
     <p className="mobile-data-note">Demo app. No live trading.</p>
    </>:<>
     <div className="mobile-title-row"><div><p>BEFORE YOU ENABLE EXECUTION</p><h3>Your risk. Defined.</h3></div><Shield aria-hidden="true"/></div>
     <div className="mobile-risk-list">{[['01','Daily loss limits','Configured against your firm’s published rules.'],['02','Position sizing','Set for your account and reviewed before use.'],['03','Session windows','Defined for your plan and strategy conditions.']].map(([n,title,body])=><div key={n}><span>{n}</span><h4>{title}</h4><p>{body}</p></div>)}</div>
     <p className="mobile-data-note">You remain responsible for monitoring your account, risk, and firm-rule changes.</p>
    </>}
   </div>
   <nav className="mobile-app-tabs" aria-label="Mobile app preview">{[{id:'overview',name:'Overview',icon:LayoutDashboard},{id:'research',name:'Research',icon:ChartNoAxesCombined},{id:'risk',name:'Risk rails',icon:Shield}].map(({id,name,icon:Icon})=><Button key={id} aria-pressed={panel===id} onClick={()=>setPanel(id as typeof panel)}><Icon/><span>{name}</span></Button>)}</nav>
   <div className="mobile-home-indicator" aria-hidden="true"/>
  </div>
 </div>
}
