
'use client'
import { useEffect, useMemo } from 'react'
import { VoiceProvider, useVoice } from '@/components/member/oracle/voice-provider'
import { VoiceDock } from '@/components/member/oracle/voice-dock'
import { viewName, type VoiceBridge } from '@/components/member/oracle/use-oracle-voice'

function AssistantDock() {
  const voice = useVoice()
  useEffect(() => {
    const open = (event: Event) => {
      const detail = (event as CustomEvent).detail
      const surface = typeof detail?.surface === 'string' ? detail.surface : detail === 'oracle' ? 'prop-oracle' : 'fit-assessment'
      voice.openVoice({ surface })
    }
    const end = () => { if (voice.live) voice.stop() }
    window.addEventListener('tradex-open-assistant', open)
    window.addEventListener('tradex-voice-takeover', end)
    window.addEventListener('tradex-film-play', end)
    return () => { window.removeEventListener('tradex-open-assistant', open); window.removeEventListener('tradex-voice-takeover', end); window.removeEventListener('tradex-film-play', end) }
  }, [voice])
  return <div className="marketing-assistant"><VoiceDock /></div>
}

export default function MarketingAssistant({ oracleReady }: { oracleReady: boolean }) {
  const bridge = useMemo<VoiceBridge>(() => ({
    oracleReady, publicKnowledge: true, workspaceAvailable: false,
    reviewFit: (answers) => { window.dispatchEvent(new CustomEvent('tradex-review-fit', { detail: { answers } })); document.getElementById('founder-seat')?.scrollIntoView({ behavior: 'smooth' }) },
    summary: () => ({ trades: 0, adherencePct: null, riskPerTrade: 0, checklistDone: 0, checklistTotal: 0, mode: 'demo', name: 'Visitor', mood: '', focus: '', page: 'Founder Pro' }),
    navigate: (view) => { if (!viewName(view)) return false; window.location.assign('/app?view=' + encodeURIComponent(view)); return true },
    appendNote: () => {}, setCheckin: () => {}, draftTrade: () => {},
    openPlaybook: () => { window.location.assign('/app?view=playbooks'); return true }, listPlaybooks: () => [],
  }), [oracleReady])
  return <VoiceProvider bridge={bridge}><AssistantDock /></VoiceProvider>
}
