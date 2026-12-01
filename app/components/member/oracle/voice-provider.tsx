'use client'

import * as React from 'react'
import { agentForSurface } from '@/lib/voice/config'
import { ConversationProvider } from '@elevenlabs/react'
import { useOracleVoice, type OracleVoiceApi, type VoiceBridge } from './use-oracle-voice'

export type VoiceContextValue = OracleVoiceApi & {
  open: boolean
  /** Open the dock on a surface. `brief` is delivered to the agent (queued until connected). `autoStart` begins the session. */
  openVoice: (opts?: { surface?: string; brief?: string; autoStart?: boolean; text?: boolean }) => void
  closeVoice: () => void
}

const VoiceContext = React.createContext<VoiceContextValue | null>(null)

/** Mounts once at the workspace root so a single agent session survives navigation. */
export function VoiceProvider({ bridge, children }: { bridge: VoiceBridge; children: React.ReactNode }) {
  return <ConversationProvider><Inner bridge={bridge}>{children}</Inner></ConversationProvider>
}

function Inner({ bridge, children }: { bridge: VoiceBridge; children: React.ReactNode }) {
  const bridgeRef = React.useRef(bridge)
  bridgeRef.current = bridge
  const voice = useOracleVoice(bridgeRef)
  const [open, setOpen] = React.useState(false)
  const openVoice = React.useCallback((opts: { surface?: string; brief?: string; autoStart?: boolean; text?: boolean } = {}) => {
    setOpen(true)
    if (opts.surface) voice.setSurface(opts.surface)
    if (opts.brief) voice.brief(opts.brief)
    if (opts.autoStart && !voice.live) void voice.start({ surface: opts.surface, text: opts.text, agent: opts.surface ? agentForSurface(opts.surface) : voice.agent })
  }, [voice])
  const closeVoice = React.useCallback(() => { if (voice.live) voice.stop(); setOpen(false) }, [voice])
  const value = React.useMemo<VoiceContextValue>(() => ({ ...voice, open, openVoice, closeVoice }), [voice, open, openVoice, closeVoice])
  return <VoiceContext.Provider value={value}>{children}</VoiceContext.Provider>
}

export function useVoice(): VoiceContextValue {
  const ctx = React.useContext(VoiceContext)
  if (!ctx) throw new Error('useVoice must be used inside VoiceProvider')
  return ctx
}
