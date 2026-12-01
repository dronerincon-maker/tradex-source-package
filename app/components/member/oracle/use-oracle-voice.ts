'use client'

import * as React from 'react'
import { useConversation } from '@elevenlabs/react'
import { agentForSurface, type VoiceAgent } from '@/lib/voice/config'
import { requestVoiceSession } from '@/lib/voice/session'
import { fitComplete, missingFitKeys, validatedFitAnswer } from '@/lib/fit-agent'
import type { IntakeAnswers } from '@/lib/voice-content'
import { oracle, type OracleAnswer, type OracleMode } from './oracle-client'

type MessagePayload = { message: string; role: 'user' | 'agent'; source?: string }

export type VoiceLine = { id: string; role: 'user' | 'agent'; text: string; at: number }
export type VoiceState = 'idle' | 'permission' | 'connecting' | 'listening' | 'speaking' | 'ended' | 'error'

export type WorkspaceSummary = { trades: number; adherencePct: number | null; riskPerTrade: number; checklistDone: number; checklistTotal: number; mode: 'demo' | 'personal'; name: string; mood: string; focus: string; page: string }
export type TradeDraft = { symbol?: string; side?: 'Long' | 'Short'; setup?: string; pnl?: number; followed?: boolean; notes?: string; date?: string }

/** What the workspace lets the agent see and do. Every mutation is a member-visible UI change, never a silent write. */
export type VoiceBridge = {
  oracleReady: boolean
  publicKnowledge?: boolean
  reviewFit?: (answers: IntakeAnswers) => void
  workspaceAvailable?: boolean
  summary: () => WorkspaceSummary
  navigate: (view: string) => boolean
  appendNote: (note: string) => void
  setCheckin: (mood: string | null, focus: string | null) => void
  draftTrade: (draft: TradeDraft) => void
  openPlaybook: (title: string) => boolean
  listPlaybooks: () => { title: string; steps: string[] }[]
}

const VIEW_MAP: Record<string, string> = { overview: 'Overview', 'trade-journal': 'Trade journal', journal: 'Trade journal', playbooks: 'Playbooks', 'risk-simulator': 'Risk simulator', psychology: 'Psychology', 'prop-oracle': 'Prop Oracle', oracle: 'Prop Oracle', accounts: 'Accounts', 'firm-rules': 'Firm rules', rules: 'Firm rules', learn: 'Learn', 'quant-lab':'Quant Lab', 'ai-hedge-fund': 'AI Hedge Fund', 'evidence-bench': 'Evidence bench', 'backtest-bench': 'Backtest bench', settings: 'Settings', sources: 'Sources' }
export const viewName = (slug: string) => VIEW_MAP[String(slug || '').toLowerCase().trim().replace(/\s+/g, '-')] || null
const MOODS = ['Focused', 'Neutral', 'Restless', 'Frustrated']

export type OracleVoiceApi = ReturnType<typeof useOracleVoice>

/**
 * One ElevenLabs session for the whole workspace. Client tools are the agent's
 * hands: they call the same routes and state setters the member's own buttons
 * do. Must render inside a ConversationProvider (see VoiceProvider).
 */
export function useOracleVoice(bridgeRef: React.MutableRefObject<VoiceBridge>) {
  const [state, setState] = React.useState<VoiceState>('idle')
  const [awaitingReply, setAwaitingReply] = React.useState(false)
  const [lines, setLines] = React.useState<VoiceLine[]>([])
  const [error, setError] = React.useState<string | null>(null)
  const [textMode, setTextMode] = React.useState(false)
  const [textSession, setTextSession] = React.useState(false)
  const [surface, setSurface] = React.useState('overview')
  const [fitDraft, setFitDraft] = React.useState<Record<string, string>>({})
  const fitDraftRef = React.useRef<IntakeAnswers>({})
  fitDraftRef.current = fitDraft
  const [agent, setAgent] = React.useState<VoiceAgent>('alex')
  const startAttempt = React.useRef(0)
  const starting = React.useRef(false)
  const [toolAnswers, setToolAnswers] = React.useState<{ question: string; mode: OracleMode; answer: OracleAnswer }[]>([])
  const pendingBriefs = React.useRef<string[]>([])
  const pendingStarter = React.useRef<{ attempt: number; text: string } | null>(null)
  const push = (role: 'user' | 'agent', text: string) => setLines((l) => [...l, { id: crypto.randomUUID(), role, text, at: Date.now() }].slice(-200))

  const clientTools = React.useMemo(() => ({
    record_fit_answer: ({ key, value }: { key: string; value: string }) => {
      const answer = validatedFitAnswer({ key, value })
      if (!answer) return 'Not saved. Use a valid topic and a short answer without contact details or credentials.'
      fitDraftRef.current = { ...fitDraftRef.current, [answer.key]: answer.value }
      setFitDraft(fitDraftRef.current)
      return 'Recorded in the editable local assessment draft in the voice dock. Nothing submitted or booked.'
    },
    advance_to_review: () => {
      const answers = fitDraftRef.current
      if (!fitComplete(answers)) return `Not opened. Missing topics: ${missingFitKeys(answers).join(', ')}.`
      if (!bridgeRef.current.reviewFit) return 'The editable draft is in the dock. No application review action exists in this workspace.'
      bridgeRef.current.reviewFit(answers)
      return 'The application review screen is open. The visitor adds contact details and chooses whether to send an email. Nothing submitted or booked.'
    },
    ask_prop_oracle: async ({ question, mode, firm_slug }: { question: string; mode?: string; firm_slug?: string }) => {
      const b = bridgeRef.current
      if (!b.oracleReady && !b.publicKnowledge) return 'No evidence service is available. Do not answer from memory.'
      const m = (['CSM', 'RULES', 'EDUCATION'].includes(String(mode).toUpperCase()) ? String(mode).toUpperCase() : 'CSM') as OracleMode
      try {
        const q = String(question || '').slice(0, 2000)
        const answer = b.publicKnowledge ? await oracle.publicQuery({ mode: m, question: q }) : await oracle.query({ mode: m, question: q, filters: firm_slug ? { firm_slug } : undefined })
        setToolAnswers((a) => [...a, { question: String(question), mode: m, answer }])
        const cites = answer.citations.map((c) => `${c.title} (${c.locator}; review by ${c.review_by}; ${c.url})`).join('; ')
        return `STATUS: ${answer.status}\nANSWER: ${answer.answer}\nLIMITATIONS: ${answer.limitations.join(' ') || 'none stated'}\nCITATIONS: ${cites || 'none'}`
      } catch (e) {
        return `Prop Oracle could not answer: ${(e as Error).message}. Say so plainly.`
      }
    },
    open_workspace_view: ({ view }: { view: string }) => (bridgeRef.current.navigate(String(view)) ? `Opened ${view}.` : `Unknown view ${view}.`),
    get_workspace_summary: () => {
      if (bridgeRef.current.workspaceAvailable === false) return 'The visitor is on the Founder Pro site, not inside a member workspace. No journal or account data is available.'
      const s = bridgeRef.current.summary()
      return `Viewing: ${s.page}. Workspace mode: ${s.mode}. Journal trades: ${s.trades}. Plan adherence: ${s.adherencePct === null ? 'no trades yet' : s.adherencePct + '%'}. Configured risk per trade: ${s.riskPerTrade} USD. Preparation checklist: ${s.checklistDone} of ${s.checklistTotal}. Mood today: ${s.mood || 'not set'}. Session focus: ${s.focus || 'not set'}.`
    },
    log_journal_note: ({ note }: { note: string }) => { if (bridgeRef.current.workspaceAvailable === false) return 'Open the member portal to record a session note. Nothing recorded.'; bridgeRef.current.appendNote(String(note || '').slice(0, 500)); return 'Noted in the session focus.' },
    set_checkin: ({ mood, focus }: { mood?: string; focus?: string }) => {
      if (bridgeRef.current.workspaceAvailable === false) return 'Open the member portal for check-ins. Nothing recorded.'
      const m = mood ? MOODS.find((x) => x.toLowerCase() === String(mood).toLowerCase()) || null : null
      if (mood && !m) return `Mood must be one of ${MOODS.join(', ')}.`
      bridgeRef.current.setCheckin(m, focus ? String(focus).slice(0, 400) : null)
      return `Check-in updated${m ? `: ${m}` : ''}${focus ? ', focus recorded' : ''}. The member can still edit it on the Psychology page.`
    },
    draft_journal_trade: ({ symbol, side, setup, pnl, followed, notes, date }: TradeDraft) => {
      if (bridgeRef.current.workspaceAvailable === false) return 'Open the member portal to draft a trade. Nothing recorded.'
      const s = side && /short/i.test(String(side)) ? 'Short' : side ? 'Long' : undefined
      bridgeRef.current.draftTrade({ symbol: symbol ? String(symbol).toUpperCase().slice(0, 12) : undefined, side: s, setup, pnl: typeof pnl === 'number' && Number.isFinite(pnl) ? pnl : undefined, followed, notes: notes ? String(notes).slice(0, 600) : undefined, date })
      return 'Drafted in the Log-a-trade form. The member reviews and saves it; nothing is saved until they press Save trade.'
    },
    open_playbook: ({ title }: { title: string }) => (bridgeRef.current.openPlaybook(String(title)) ? `Opened the ${title} playbook.` : `Playbooks available: ${bridgeRef.current.listPlaybooks().map((p) => p.title).join(', ')}.`),
    list_playbooks: () => bridgeRef.current.listPlaybooks().map((p) => `${p.title}: ${p.steps.join(' ')}`).join('\n'),
  }), [bridgeRef])

  // Callbacks are attached to a specific start attempt below, so teardown from
  // an old assistant cannot overwrite the selected assistant's state.
  const onConnect = React.useCallback(() => { starting.current = false; setAwaitingReply(false); setState('listening'); setError(null) }, [])
  const onDisconnect = React.useCallback(() => { starting.current = false; pendingStarter.current = null; setAwaitingReply(false); setState((s) => (s === 'error' ? s : 'ended')) }, [])
  const onMessage = React.useCallback((p: MessagePayload) => { setAwaitingReply(p.role === 'user'); push(p.role === 'user' ? 'user' : 'agent', p.message) }, [])
  const onModeChange = React.useCallback(({ mode }: { mode: 'speaking' | 'listening' }) => setState((s) => (s === 'listening' || s === 'speaking' ? (mode === 'speaking' ? 'speaking' : 'listening') : s)), [])
  const onError = React.useCallback((message: string) => { starting.current = false; pendingStarter.current = null; setAwaitingReply(false); setError(message || 'Connection dropped.'); setState('error') }, [])
  const options = React.useMemo(() => ({ clientTools, micMuted: textSession ? undefined : textMode }), [clientTools, textMode, textSession])
  const conversation = useConversation(options)
  const { startSession, endSession, sendUserMessage, sendContextualUpdate, status } = conversation
  const connected = status === 'connected'
  const volumeSource = React.useRef({ conversation, connected, textSession, textMode })
  volumeSource.current = { conversation, connected, textSession, textMode }
  const getInputVolume = React.useCallback(() => {
    const current = volumeSource.current
    return current.connected && !current.textSession && !current.textMode ? current.conversation.getInputVolume() : 0
  }, [])
  const getOutputVolume = React.useCallback(() => {
    const current = volumeSource.current
    return current.connected && !current.textSession ? current.conversation.getOutputVolume() : 0
  }, [])
  const getLevel = React.useCallback(() => Math.max(getInputVolume(), getOutputVolume()), [getInputVolume, getOutputVolume])

  // The current React SDK starts asynchronously and returns void. Wait for the
  // connected status before sending a starter, and discard cancelled attempts.
  React.useEffect(() => {
    const pending = pendingStarter.current
    if (!connected || !pending) return
    pendingStarter.current = null
    if (pending.attempt !== startAttempt.current) return
    try {
      sendUserMessage(pending.text)
      push('user', pending.text)
      setAwaitingReply(true)
    } catch {
      setError('Your question could not be sent. Type it below to retry.')
    }
  }, [connected, sendUserMessage])

  // Briefs queued before the session opened are delivered once it is live.
  React.useEffect(() => { if (connected && pendingBriefs.current.length) { for (const b of pendingBriefs.current) sendContextualUpdate(b); pendingBriefs.current = [] } }, [connected, sendContextualUpdate])

  const start = React.useCallback(async (opts: { surface?: string; text?: boolean; agent?: VoiceAgent; message?: string } = {}) => {
    if (starting.current || status === 'connected') return
    starting.current = true
    const attempt = ++startAttempt.current
    const current = () => attempt === startAttempt.current
    let delegated = false
    pendingStarter.current = opts.message?.trim() ? { attempt, text: opts.message.trim().slice(0, 2000) } : null
    setError(null)
    setAwaitingReply(false)
    const b = bridgeRef.current
    const s = b.summary()
    const selectedSurface = opts.surface || surface
    const selectedAgent = opts.agent || agent
    setSurface(selectedSurface)
    setAgent(selectedAgent)
    let text = Boolean(opts.text)
    setTextMode(text)
    setLines([])
    setToolAnswers([])
    setState('connecting')
    try {
      window.dispatchEvent(new Event('tradex-fit-stop'))
      // Validate the secure session before prompting for microphone access.
      let credential = await requestVoiceSession(selectedAgent, fetch, text ? 'websocket' : 'webrtc')
      if (!current()) return
      if (!text) {
        setState('permission')
        try { const stream = await navigator.mediaDevices.getUserMedia({ audio: true }); stream.getTracks().forEach((t) => t.stop()) }
        catch { text = true; if (current()) setTextMode(true); credential = await requestVoiceSession(selectedAgent, fetch, 'websocket') }
      }
      if (!current()) return
      setState('connecting')
      const dynamicVariables = { member_name: s.name, workspace_mode: s.mode, oracle_ready: b.oracleReady || !!b.publicKnowledge, knowledge_scope: b.publicKnowledge ? 'public_sources' : 'member_sources', review_available: !!b.reviewFit, surface: selectedSurface, text_only: text, journal_trades: s.trades, checklist_done: s.checklistDone }
      setTextSession(text)
      const transport = text ? { signedUrl: credential, connectionType: 'websocket' as const } : { conversationToken: credential, connectionType: 'webrtc' as const }
      startSession({ ...transport, textOnly: text, overrides: { conversation: { textOnly: text } }, dynamicVariables,
        onConnect: () => { if (current()) onConnect() },
        onDisconnect: () => { if (current()) onDisconnect() },
        onMessage: (message) => { if (current()) onMessage(message) },
        onModeChange: (mode) => { if (current()) onModeChange(mode) },
        onError: (message) => { if (current()) onError(message) },
      })
      delegated = true
      if (!current()) endSession()
    } catch (e) {
      if (current()) { pendingStarter.current = null; setError(e instanceof Error ? e.message : 'Voice could not connect. Please try again.'); setState('error') }
    } finally { if (current() && !delegated) starting.current = false }
  }, [bridgeRef, startSession, endSession, status, surface, agent, onConnect, onDisconnect, onMessage, onModeChange, onError])

  const stop = React.useCallback(() => { setAwaitingReply(false); pendingStarter.current = null; ++startAttempt.current; starting.current = false; pendingBriefs.current = []; void endSession(); setState('ended') }, [endSession])
  const selectAgent = React.useCallback((next: VoiceAgent) => { if (next === agent) return; stop(); setAgent(next); setLines([]); setToolAnswers([]); setError(null); setState('idle') }, [agent, stop])
  const selectSurface = React.useCallback((next: string) => { setSurface(next); selectAgent(agentForSurface(next)) }, [selectAgent])
  const sendText = React.useCallback((text: string) => { const t = text.trim(); if (!t || !connected) return; setAwaitingReply(true); sendUserMessage(t); push('user', t) }, [sendUserMessage, connected])
  const brief = React.useCallback((text: string) => { if (connected) sendContextualUpdate(text); else pendingBriefs.current = [...pendingBriefs.current.slice(-4), text] }, [connected, sendContextualUpdate])
  const reset = React.useCallback(() => { setAwaitingReply(false); setLines([]); setState('idle'); setError(null); pendingBriefs.current = [] }, [])
  const live = state === 'listening' || state === 'speaking' || state === 'connecting' || state === 'permission'

  return { getLevel, getInputVolume, getOutputVolume, awaitingReply: connected && awaitingReply && !conversation.isSpeaking, state, lines, error, textMode, textSession, setTextMode, surface, setSurface: selectSurface, agent, selectAgent, start, stop, sendText, brief, reset, connected, live, isSpeaking: conversation.isSpeaking, toolAnswers, fitDraft, setFitDraft }
}
