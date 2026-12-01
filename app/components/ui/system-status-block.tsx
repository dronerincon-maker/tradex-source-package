'use client';
import { useEffect, useId, useState } from 'react';
import { ChevronDown, ChevronUp, Circle, AlertTriangle, CheckCircle } from 'lucide-react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Card, CardContent } from './card';
import { Button } from './button';

type Status = 'operational' | 'degraded' | 'down';
type HistoryPoint = 0 | 1 | 2;
type Service = {name:string; description:string; status:Status; lastIncident?:string; history:HistoryPoint[]};
// Illustrative product states, never presented as measured service uptime.
const history = (events:Record<number,HistoryPoint>={}):HistoryPoint[] => Array.from({length:30},(_,day)=>events[day+1]??1);
const SERVICES:Service[] = [
 {name:'ORB Engine',description:'Opening-range conditions',status:'operational',history:history()},
 {name:'PIVOTS Engine',description:'Structure-level conditions',status:'operational',lastIncident:'Day 07',history:history({7:2})},
 {name:'Execution server',description:'Managed Windows infrastructure',status:'operational',lastIncident:'Day 18',history:history({18:2,19:2})},
 {name:'Platform connection',description:'Your supported prop-firm account',status:'operational',lastIncident:'Day 24',history:history({24:0})},
];
const INCIDENTS = [
 {service:'Platform connection',date:'Day 24',description:'Example: connection interrupted, then restored after reauthentication.',type:'down' as Status},
 {service:'Execution server',date:'Day 18',description:'Example: a scheduled Windows update and restart completed.',type:'degraded' as Status},
 {service:'PIVOTS Engine',date:'Day 07',description:'Example: engine maintenance completed before the next session.',type:'degraded' as Status},
];
const labels = {0:'Interruption',1:'Operational',2:'Maintenance'};
function UptimeBar({service}:{service:Service}) {
 const events=service.history.flatMap((value,index)=>value===1?[]:[`day ${index+1}: ${labels[value].toLowerCase()}`]);
 return <div className="status-history-bar" role="img" aria-label={`${service.name}, 30 illustrative days. ${events.length?events.join('; '):'All shown as operational'}.`}>
  {service.history.map((value,index)=><span key={index} aria-hidden="true" data-state={value} title={`Example day ${index+1}: ${labels[value]}`}/>)}
 </div>;
}
function StatusIcon({status}:{status:Status}) {
 const Icon=status==='operational'?CheckCircle:status==='degraded'?AlertTriangle:Circle;
 return <Icon className={`status-icon status-${status}`} size={16} aria-hidden="true"/>;
}
export default function SystemStatusBlock() {
 const [showIncidents,setShowIncidents]=useState(false);
 const historyId=useId(),titleId=useId();
 useEffect(()=>{const frame=requestAnimationFrame(()=>ScrollTrigger.refresh());return()=>cancelAnimationFrame(frame)},[showIncidents]);
 return <Card className="system-status-card" role="region" aria-labelledby={titleId}><CardContent>
  <div className="status-card-header"><div><span className="status-preview-label">INTERACTIVE PREVIEW</span><h3 id={titleId}>System Status</h3></div>
   <Button className="status-history-toggle" aria-expanded={showIncidents} aria-controls={historyId} aria-label={showIncidents?'Hide incident history':'Show incident history'} onClick={()=>setShowIncidents(value=>!value)}>
    {showIncidents?<ChevronUp size={14}/>:<ChevronDown size={14}/>}<span>{showIncidents?'Hide history':'Incident History'}</span>
   </Button>
  </div>
  <div className="status-services">{SERVICES.map(service=><div className="status-service" key={service.name}>
   <div className="status-service-line"><StatusIcon status={service.status}/><span className="status-service-name">{service.name}</span><span className="status-service-state">{service.status}</span>{service.lastIncident&&<span className="status-last-incident">Last: {service.lastIncident}</span>}</div>
   <p className="status-service-description">{service.description}</p><UptimeBar service={service}/>
  </div>)}</div>
  <div className="status-history-scale"><span>30 illustrative days</span><span>Most recent</span></div>
  <div className="status-legend" aria-label="History legend"><span><i data-state="1"/>Operational</span><span><i data-state="2"/>Maintenance</span><span><i data-state="0"/>Interruption</span></div>
  <div id={historyId} className="status-incidents" hidden={!showIncidents}><h4>Incident History <span>Example events</span></h4>
   {INCIDENTS.map(incident=><div className="status-incident" key={incident.service}><StatusIcon status={incident.type}/><div><p><strong>{incident.service}</strong><span>{incident.date}</span></p><p>{incident.description}</p></div></div>)}
  </div>
  <p className="status-demo-note">Illustrative status and history for a managed TradeXLabs setup.</p>
 </CardContent></Card>;
}
