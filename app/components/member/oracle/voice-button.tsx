'use client'

import { AudioLines } from 'lucide-react'
import { useVoice } from './voice-provider'

/** A voice entry point for a surface: opens the shared dock with a brief and starts the session. */
export function VoiceButton({ surface, brief, label = 'Talk it through', className = 'tx-button', autoStart = true, onOpen }: { surface: string; brief?: string; label?: string; className?: string; autoStart?: boolean; onOpen?: () => void }) {
  const v = useVoice()
  return <button type="button" className={className} onClick={() => { onOpen?.(); v.openVoice({ surface, brief, autoStart }) }}><AudioLines size={15} /> {label}</button>
}
