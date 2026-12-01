'use client'

import * as React from 'react'
import { AudioLines, Keyboard, Mic, MicOff, PhoneOff, Send, X } from 'lucide-react'
import { VOICE_LABELS } from '@/lib/voice/config'
import { useVoice } from './voice-provider'
import { AgentOrb } from '@/components/ui/agent-orb'
import { voiceOrbState } from '@/lib/voice/orb-state'

const STATE_LABEL: Record<string, string> = { idle: 'Ready', permission: 'Microphone permission…', connecting: 'Connecting…', listening: 'Listening', speaking: 'Speaking', ended: 'Session ended', error: 'Connection issue' }
const SURFACE_COPY: Record<string, string> = {
  overview: 'Ask for a session read: what the journal shows, what is left on the checklist, where the risk sits.',
  'prop-oracle': 'Ask about the product, firm rules, or research. Prop Oracle is an AI assistant. Missing evidence means it should say so.',
  'firm-rules': 'Drawdown. Consistency. Payout conditions. Ask Prop Oracle what to check, then confirm current rules with your firm.',
  'evidence-bench': 'Question the sample, drawdown, and assumptions. Ask Prop Oracle what the research does and does not show.',
  psychology: 'Talk through how you are arriving. The agent can record your mood and one process goal; you can edit both afterwards.',
  playbooks: 'Have a playbook walked through step by step, then mark it reviewed yourself.',
  'trade-journal': 'Dictate a closed trade. The agent drafts it into the form; nothing is saved until you press Save trade.',
  help: 'Ask how the workspace fits together and where to start.',
  settings: 'Voice preferences and a quick session test.',
}

/** The floating voice dock. One instance, mounted at the workspace root; every voice button opens it. */
export function VoiceDock() {
  const v = useVoice()
  const [draft, setDraft] = React.useState('')
  const logRef = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight }, [v.lines.length])
  if (!v.open) return <button type="button" className={`tx-voice-fab ${v.live ? 'live' : ''}`} onClick={() => v.openVoice()} aria-label="Talk to Alex or Oracle"><AudioLines size={18} /><span>{v.live ? STATE_LABEL[v.state] : 'Talk to Alex or Oracle'}</span></button>
  return (
    <div className={`tx-voice floating state-${v.state}`} role="region" aria-label="TradeX voice assistant">
      <div className="tx-voice-head">
        <AgentOrb agent={v.agent} size={72} state={voiceOrbState(v.state, v.textSession, v.textMode, v.awaitingReply)} getInputVolume={v.getInputVolume} getOutputVolume={v.getOutputVolume}/>
        <div><strong>{VOICE_LABELS[v.agent]}</strong><small>{v.awaitingReply ? 'Thinking' : v.connected && v.textSession ? 'Text chat' : v.connected && v.textMode && v.state === 'listening' ? 'Mic off' : STATE_LABEL[v.state]}{v.textSession && v.live ? '' : v.textMode && v.live ? ' · mic off' : ''} · {v.surface.replace(/-/g, ' ')}</small></div>
        <button type="button" className="tx-icon" aria-label={v.live ? 'End and close voice' : 'Close voice'} onClick={() => (v.live ? v.closeVoice() : v.closeVoice())}><X size={16} /></button>
      </div>
      <div className="tx-voice-actions" role="group" aria-label="Choose your assistant">
        <button type="button" className={`tx-button ${v.agent === 'alex' ? 'primary' : ''}`} aria-pressed={v.agent === 'alex'} onClick={() => v.setSurface('fit-assessment')}>Alex · Setup</button>
        <button type="button" className={`tx-button ${v.agent === 'oracle' ? 'primary' : ''}`} aria-pressed={v.agent === 'oracle'} onClick={() => v.setSurface('prop-oracle')}>Prop Oracle</button>
      </div>
      {v.agent === 'alex' && Object.keys(v.fitDraft).length > 0 && <details className="tx-voice-log" open><summary>Review my assessment · local draft</summary><p>Editable in this session. Nothing submitted or booked.</p>{Object.entries(v.fitDraft).map(([key, value]) => <label key={key} style={{display: 'grid', gap: 4, marginTop: 8}}>{key}<textarea aria-label={`Assessment ${key}`} value={value} maxLength={600} onChange={(e) => v.setFitDraft((d) => ({ ...d, [key]: e.target.value }))} /></label>)}</details>}
      {v.toolAnswers.length > 0 && <div className="tx-voice-log" aria-label="Oracle evidence">{v.toolAnswers.map(({ question, answer }, i) => <div key={i} className="tx-voice-line agent"><small>{answer.status}</small><p>{question}</p><p>{answer.answer}</p>{answer.citations.map((c, j) => <p key={j}>{c.url ? <a href={c.url} target="_blank" rel="noreferrer">{c.title}</a> : c.title} · {c.locator}</p>)}{answer.limitations.map((l, j) => <p key={j}>{l}</p>)}</div>)}</div>}
      {v.lines.length > 0 && <div ref={logRef} className="tx-voice-log" role="log" aria-live="polite">{v.lines.map((l) => <div key={l.id} className={`tx-voice-line ${l.role}`}><small>{l.role === 'user' ? 'You' : VOICE_LABELS[v.agent]}</small><p>{l.text}</p></div>)}</div>}
      {v.error && <p className="tx-voice-error" role="alert">{v.error}</p>}
      {!v.live && v.state !== 'ended' && (
        <div className="tx-voice-idle">
          <p>{v.agent === 'alex' ? 'Missed entries? Too much screen time? Talk through the friction with Alex, your AI setup assistant.' : SURFACE_COPY[v.surface] || SURFACE_COPY['prop-oracle']}</p>
          <div className="tx-voice-actions"><button type="button" className="tx-button primary" onClick={() => v.start({ surface: v.surface })}><Mic size={15} /> Start voice</button><button type="button" className="tx-button" onClick={() => v.start({ surface: v.surface, text: true })}><Keyboard size={15} /> Type instead</button></div>
          <div className="tx-voice-actions" role="group" aria-label={`Start a text conversation with ${v.agent === 'alex' ? 'Alex' : 'Prop Oracle'}`}>
            {(v.agent === 'alex'
              ? [{ label: 'Check my fit', message: 'Help me work out whether Founder Pro fits my trading setup.' }, { label: 'Cut my screen time', message: 'I want to spend less time watching charts. Can we assess whether the automation fits my process?' }]
              : [{ label: 'What’s included?', message: 'What does Founder Pro include?' }, { label: 'Compare the algorithms', message: 'Which algorithms are documented in the portfolio, and what do the backtests actually show?' }]
            ).map(prompt => <button key={prompt.label} type="button" className="tx-button" onClick={() => v.start({ surface: v.surface, text: true, message: prompt.message })}><Keyboard size={13}/>{prompt.label}</button>)}
          </div>
          {v.agent === 'oracle' && <a className="tx-button" href="/app?view=prop-oracle">Open source-backed text answers</a>}
          <p className="tx-preview-note">Microphone turns on only after you press start. The conversation is transcribed. No trading advice, no performance promises.</p>
        </div>
      )}
      {v.live && (
        <>
          <form className="tx-chat-input tx-voice-input" onSubmit={(e) => { e.preventDefault(); v.sendText(draft); setDraft('') }}>
            <input aria-label={`Type to ${VOICE_LABELS[v.agent]}`} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={v.textMode ? 'Type your message…' : 'Or type here…'} />
            <button type="submit" className="tx-button primary" disabled={!draft.trim() || !v.connected} aria-label="Send"><Send size={15} /></button>
          </form>
          <div className="tx-voice-actions">
            {!v.textSession && <button type="button" className="tx-button" onClick={() => v.setTextMode(!v.textMode)} aria-pressed={v.textMode}>{v.textMode ? <MicOff size={15} /> : <Mic size={15} />} {v.textMode ? 'Mic off' : 'Mic on'}</button>}
            <button type="button" className="tx-button" onClick={v.stop}><PhoneOff size={15} /> End</button>
          </div>
        </>
      )}
      {v.state === 'ended' && <div className="tx-voice-actions"><button type="button" className="tx-button primary" onClick={() => { v.reset(); void v.start({ surface: v.surface }) }}><Mic size={15} /> New session</button><button type="button" className="tx-button" onClick={v.reset}>Clear</button></div>}
    </div>
  )
}
