'use client'

import * as React from 'react'
import { ArrowUpRight, ExternalLink, Send, Sparkles, ThumbsDown, ThumbsUp } from 'lucide-react'
import { Panel } from '../panel'
import WovenSphere from '@/components/ui/woven-sphere'
import { MODE_LABEL, oracle, OracleRequestError, STATUS_LABEL, type OracleAnswer, type OracleMe, type OracleMode } from './oracle-client'
import { useVoice } from './voice-provider'
import type { PlatformStatus } from '@/lib/auth/config'

type Turn = { id: string; question: string; mode: OracleMode; answer?: OracleAnswer; error?: string; pending?: boolean }

const PROMPTS: Record<OracleMode, string[]> = {
  CSM: ['What does Full Automation include?', 'How is TradeX Pro billed?', 'Where does my automation run on each rung?'],
  RULES: ['What is the daily loss rule for my selected firm and account?', 'When was that rule last verified?', 'How far is my latest snapshot from the stored threshold?'],
  EDUCATION: ['What does a trailing drawdown rule mean?', 'How should I read the QuantORB 3.1 evidence package?', 'Why is percent profitable not published as a rate?'],
}

const fdate = (s: string | null) => (s ? new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')

export function OraclePanel({ platform, theme, scriptedFallback }: { platform: PlatformStatus; theme: 'light' | 'dark'; scriptedFallback: (q: string) => string }) {
  const ready = platform.oracle
  const voice = useVoice()
  const [me, setMe] = React.useState<OracleMe | null>(null)
  const [meError, setMeError] = React.useState<string | null>(null)
  const [mode, setMode] = React.useState<OracleMode>('CSM')
  const [firm, setFirm] = React.useState(''); const [accountType, setAccountType] = React.useState('evaluation'); const [phase, setPhase] = React.useState('phase_1'); const [snapshot, setSnapshot] = React.useState('')
  const [turns, setTurns] = React.useState<Turn[]>([])
  const [prompt, setPrompt] = React.useState('')
  const logRef = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => { if (!ready) return; oracle.me().then(setMe).catch((e) => setMeError(e instanceof OracleRequestError ? `${e.code}: ${e.message}` : String(e))) }, [ready])
  React.useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight }, [turns])

  const ask = async (question: string) => {
    const q = question.trim(); if (!q) return
    setPrompt('')
    const id = crypto.randomUUID()
    if (!ready) { setTurns((t) => [...t, { id, question: q, mode, answer: undefined, error: undefined, pending: false }, { id: id + 's', question: '', mode, error: undefined, pending: false, answer: scriptedAnswer(scriptedFallback(q), mode) }]); return }
    setTurns((t) => [...t, { id, question: q, mode, pending: true }])
    try {
      const filters: Record<string, string | null> = mode === 'RULES' && firm ? { firm_slug: firm, account_type: accountType, phase } : {}
      const answer = await oracle.query({ mode, question: q, filters, account_snapshot_id: mode === 'RULES' && snapshot ? snapshot : null })
      setTurns((t) => t.map((x) => (x.id === id ? { ...x, answer, pending: false } : x)))
    } catch (e) {
      const msg = e instanceof OracleRequestError ? `${e.code}: ${e.message}${e.details && typeof e.details === 'object' && 'validation_errors' in (e.details as object) ? ' · ' + ((e.details as { validation_errors: string[] }).validation_errors || []).join('; ') : ''}` : (e as Error).message
      setTurns((t) => t.map((x) => (x.id === id ? { ...x, error: msg, pending: false } : x)))
    }
  }
  // Answers the agent fetched through ask_prop_oracle appear in the transcript too.
  const seen = React.useRef(0)
  React.useEffect(() => { const fresh = voice.toolAnswers.slice(seen.current); seen.current = voice.toolAnswers.length; if (fresh.length) setTurns((t) => [...t, ...fresh.map((f) => ({ id: crypto.randomUUID(), question: `🎙 ${f.question}`, mode: f.mode, answer: f.answer }))]) }, [voice.toolAnswers])

  return (
    <div className="tx-oracle-grid">
      <Panel title="Prop Oracle" description={ready ? `Evidence-bound answers · ${me ? me.tenant.tenant_name : 'connecting…'}` : 'Scripted preview · the platform is not configured'} className="tx-oracle-panel" action={<span className={`tx-status ${ready ? '' : 'roadmap'}`}><i />{ready ? 'Live' : 'Preview'}</span>}>
        <div className="tx-oracle-modes" role="tablist" aria-label="Answer mode">
          {(['CSM', 'RULES', 'EDUCATION'] as OracleMode[]).map((m) => <button key={m} role="tab" aria-selected={mode === m} className={`tx-pill ${mode === m ? 'on' : ''}`} aria-pressed={mode === m} onClick={() => setMode(m)}>{MODE_LABEL[m]}</button>)}
          <button type="button" className="tx-pill voice" onClick={() => voice.openVoice({ surface: 'prop-oracle', autoStart: true, brief: `Member opened Prop Oracle in ${MODE_LABEL[mode]} mode.` })} aria-pressed={voice.open}>🎙 {voice.live ? 'Voice live' : 'Ask by voice'}</button>
        </div>
        {mode === 'RULES' && ready && (
          <div className="tx-oracle-filters">
            <label>Firm<select value={firm} onChange={(e) => setFirm(e.target.value)}><option value="">Any approved firm</option>{(me?.firms || []).map((f) => <option key={f.id} value={f.slug}>{f.name}{f.status !== 'supported' ? ` · ${f.status}` : ''}</option>)}</select></label>
            <label>Account type<input value={accountType} onChange={(e) => setAccountType(e.target.value)} /></label>
            <label>Phase<input value={phase} onChange={(e) => setPhase(e.target.value)} /></label>
            <label>Snapshot<select value={snapshot} onChange={(e) => setSnapshot(e.target.value)}><option value="">No account snapshot</option>{(me?.snapshots || []).map((s) => <option key={s.id} value={s.id}>{fdate(s.captured_at)} · balance {s.balance ?? '—'} · daily {s.daily_pnl ?? '—'}</option>)}</select></label>
          </div>
        )}
        <div ref={logRef} className={`tx-chat tx-oracle-chat ${turns.length ? 'has-messages' : 'is-empty'}`}>
          <div className="tx-chat-intro">
            <div className="tx-oracle-visual"><WovenSphere density={10} dotSize={75} scale={85} background="transparent" baseColor={theme === 'dark' ? '#9368FF' : '#6400FF'} accentColor={theme === 'dark' ? '#CC6DDF' : '#A000B4'} /></div>
            <h2>{ready ? 'Ask the rules. Get receipts.' : 'Bring the process into focus.'}</h2>
            <p>{ready ? 'Every factual claim carries a citation to an approved, versioned source. The Oracle abstains when the evidence will not carry the answer.' : 'Start with your risk, your preparation, or your execution.'}</p>
            <div className="tx-chat-prompts">{(ready ? PROMPTS[mode] : ['Review my execution', 'Help me prepare a session', 'Review my risk per trade']).map((q) => <button className="tx-button" key={q} onClick={() => ask(q)}>{q}<ArrowUpRight size={14} /></button>)}</div>
          </div>
          <div role="log" aria-label="Conversation with Prop Oracle" aria-live="polite">
            {turns.map((t) => (
              <React.Fragment key={t.id}>
                {t.question && <div className="tx-message user"><small>You · {MODE_LABEL[t.mode]}</small><p>{t.question}</p></div>}
                {t.pending && <div className="tx-message"><small>Prop Oracle</small><p className="tx-oracle-pending">Retrieving approved evidence…</p></div>}
                {t.error && <div className="tx-message error"><small>Prop Oracle · error</small><p>{t.error}</p></div>}
                {t.answer && <AnswerCard answer={t.answer} ready={ready} />}
              </React.Fragment>
            ))}
          </div>
        </div>
        <form className="tx-chat-input" onSubmit={(e) => { e.preventDefault(); ask(prompt) }}>
          <input aria-label="Message Prop Oracle" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={ready ? `Ask in ${MODE_LABEL[mode]} mode…` : 'Ask about your trading process…'} />
          <button className="tx-button primary" disabled={!prompt.trim()} aria-label="Send message"><Send size={17} /></button>
        </form>
        <p className="tx-preview-note">{ready ? 'No trade execution. No personalized trade recommendations. Historical evidence is not a prediction of future results.' : 'Preview only. No connected AI, live market data, or trade execution.'}{meError ? ` · ${meError}` : ''}</p>
      </Panel>
      <aside className="tx-oracle-side">
        <Panel title="How answers are built" description="The pipeline, in order">
          <ol className="tx-oracle-steps">
            <li><strong>Policy gate</strong> refuses execution, personalized advice, guarantees and credential requests before any model runs.</li>
            <li><strong>Hybrid retrieval</strong> over approved, current, mode-permitted sources inside your tenant (full-text and semantic, fused).</li>
            <li><strong>Freshness and conflict gates</strong> abstain on stale or conflicting critical sources.</li>
            <li><strong>Deterministic calculators</strong> produce every threshold comparison; the model only explains them.</li>
            <li><strong>Structured answer</strong> from Claude, validated: every claim cited, every number traced, or it is rejected.</li>
            <li><strong>Atomic audit</strong> stores answer, citations and calculations with a hash-chained event.</li>
          </ol>
        </Panel>
        <Panel title="Platform status" description={ready ? 'All providers connected' : 'Configuration required'}>
          <ul className="tx-oracle-status">
            {[['Sign-in (Clerk)', platform.clerk], ['Database (Supabase)', platform.supabase], ['Reasoning model (Claude)', platform.reasoningModel], ['Embeddings (OpenAI)', platform.embeddingModel]].map(([k, ok]) => <li key={String(k)}><span className={`tx-status ${ok ? '' : 'roadmap'}`}><i />{ok ? 'connected' : 'missing'}</span>{k}</li>)}
            <li><span className={`tx-status ${platform.evidenceStatus === 'approved' ? '' : 'validation'}`}><i />{platform.evidenceStatus}</span>Evidence library</li>
          </ul>
          {!ready && <p className="tx-preview-note" style={{ textAlign: 'left' }}>Set the keys in .env.local (see .env.example), run the migrations and the seed, then reload.</p>}
        </Panel>
      </aside>
    </div>
  )
}

function scriptedAnswer(text: string, mode: OracleMode): OracleAnswer {
  return { trace_id: 'preview', answer_id: 'preview', tenant_id: 'preview', mode, status: 'limited', answer: text, claims: [], calculations: [], citations: [], limitations: ['Scripted preview. No approved source was retrieved; this text is derived from your local journal only.'], next_actions: [], escalation: { recommended: false, reason: null }, model: { provider: 'scripted', name: 'preview' }, latency_ms: 0 }
}

function AnswerCard({ answer, ready }: { answer: OracleAnswer; ready: boolean }) {
  const [fb, setFb] = React.useState<string | null>(null)
  const [action, setAction] = React.useState<{ id: string; preview: string; expires: string; state: 'pending' | 'done' | 'error'; note?: string } | null>(null)
  const cite = new Map(answer.citations.map((c) => [c.citation_id, c]))
  const feedback = async (rating: 'helpful' | 'not_helpful' | 'incorrect') => {
    if (!ready) return
    try { const r = await oracle.feedback({ answer_id: answer.answer_id, rating }); setFb(r.escalated ? 'Thanks. Routed to review.' : 'Thanks.') } catch (e) { setFb((e as Error).message) }
  }
  const startAction = async (type: 'open_support_case' | 'request_source_review' | 'request_onboarding_help' | 'request_access_review') => {
    try { const p = await oracle.previewAction({ answer_id: answer.answer_id, action_type: type, parameters: { summary: answer.answer.slice(0, 500), trace_id: answer.trace_id } }); setAction({ id: p.action_id, preview: p.preview, expires: p.expires_at, state: 'pending' }) } catch (e) { setAction({ id: '', preview: '', expires: '', state: 'error', note: (e as Error).message }) }
  }
  const confirm = async () => { if (!action) return; try { const r = await oracle.confirmAction(action.id); setAction({ ...action, state: 'done', note: r.external_reference ? `Reference ${r.external_reference}` : 'Sent.' }) } catch (e) { setAction({ ...action, state: 'error', note: (e as Error).message }) } }
  return (
    <div className={`tx-message tx-answer status-${answer.status}`}>
      <small>Prop Oracle · <span className={`tx-status ${answer.status === 'supported' ? '' : answer.status === 'limited' ? 'validation' : 'roadmap'}`}><i />{STATUS_LABEL[answer.status]}</span>{answer.model.provider !== 'scripted' && <span className="tx-answer-meta"> · {answer.model.name} · {answer.latency_ms} ms</span>}</small>
      <p>{answer.answer}</p>
      {answer.claims.length > 0 && <ul className="tx-claims">{answer.claims.map((c, i) => <li key={i}>{c.text} <span className="tx-cites">{c.citation_ids.map((id) => { const s = cite.get(id); return <span key={id} className="tx-cite" title={s ? `${s.title} · ${s.locator}` : id}>{s ? s.title.split(' · ')[0].slice(0, 28) : id}</span> })}</span></li>)}</ul>}
      {answer.calculations.length > 0 && <table className="tx-calcs"><thead><tr><th>Calculation</th><th>Formula</th><th>Inputs</th><th>Result</th><th>State</th></tr></thead><tbody>{answer.calculations.map((c, i) => <tr key={i}><td>{c.rule_name || c.name}</td><td className="mono">{c.formula}</td><td className="mono">{Object.entries(c.inputs).filter(([k]) => k !== 'unit').map(([k, v]) => `${k}=${String(v)}`).join(' ')}</td><td className="mono">{typeof c.result === 'object' ? JSON.stringify(c.result) : String(c.result)} {c.unit || ''}</td><td><span className={`tx-badge ${/breach|outside|not_/.test(c.state) ? 'amber' : ''}`}>{c.state.replace(/_/g, ' ')}</span></td></tr>)}</tbody></table>}
      {answer.citations.length > 0 && <div className="tx-sources"><small>Sources</small>{answer.citations.map((c) => <div key={c.citation_id} className="tx-source"><span><strong>{c.title}</strong> <em>{c.locator}</em></span><span className="mono">{c.domain} · {c.authority} · effective {fdate(c.effective_from)}{c.review_by ? ` · review by ${fdate(c.review_by)}` : ''}{c.synthetic ? ' · SYNTHETIC' : ''}{c.url && <a href={c.url} target="_blank" rel="noreferrer" aria-label="Open source"><ExternalLink size={11} /></a>}</span></div>)}</div>}
      {answer.limitations.length > 0 && <ul className="tx-limits">{answer.limitations.map((l, i) => <li key={i}>{l}</li>)}</ul>}
      {answer.escalation.recommended && <p className="tx-escalate">Escalation recommended{answer.escalation.reason ? `: ${answer.escalation.reason}` : ''}.</p>}
      {ready && answer.answer_id !== 'preview' && (
        <div className="tx-answer-foot">
          <div className="tx-answer-actions">
            {answer.next_actions.filter((a) => a.type === 'open_support_case' || a.type === 'contact_support').length > 0 || answer.escalation.recommended ? <button type="button" className="tx-button" onClick={() => startAction('open_support_case')}>Open support case</button> : null}
            <button type="button" className="tx-button" onClick={() => startAction('request_source_review')}>Request source review</button>
          </div>
          <div className="tx-answer-fb">{fb ? <span>{fb}</span> : <><button type="button" className="tx-icon" aria-label="Helpful" onClick={() => feedback('helpful')}><ThumbsUp size={14} /></button><button type="button" className="tx-icon" aria-label="Not helpful" onClick={() => feedback('not_helpful')}><ThumbsDown size={14} /></button><button type="button" className="tx-text-button" onClick={() => feedback('incorrect')}>Report as incorrect</button></>}</div>
        </div>
      )}
      {action && <div className="tx-note tx-action">{action.state === 'pending' && <><strong>Confirm this action</strong><p>{action.preview}</p><p className="tx-preview-note" style={{ textAlign: 'left' }}>Expires {fdate(action.expires)} · nothing is sent until you confirm.</p><div className="tx-answer-actions"><button type="button" className="tx-button primary" onClick={confirm}>Confirm and send</button><button type="button" className="tx-button" onClick={() => setAction(null)}>Cancel</button></div></>}{action.state === 'done' && <><strong>Sent.</strong><p>{action.note}</p></>}{action.state === 'error' && <><strong>Action not completed</strong><p>{action.note}</p></>}</div>}
    </div>
  )
}

export const OracleIcon = Sparkles
