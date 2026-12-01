'use client'
import * as React from 'react'
import { ArrowLeft, Moon, Sun } from 'lucide-react'
import { SignalRoom } from './signal-room'
export function SignalRoomStandalone(){const[dark,setDark]=React.useState(false);return <main className="sr-standalone" data-theme={dark?'dark':'light'}><header><a href="/app?view=signal-room"><ArrowLeft size={15}/> TradeXLabs workspace</a><button onClick={()=>setDark(v=>!v)} aria-label={dark?'Switch to light theme':'Switch to dark theme'}>{dark?<Sun size={17}/>:<Moon size={17}/>}</button></header><SignalRoom/></main>}
