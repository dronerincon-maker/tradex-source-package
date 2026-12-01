'use client'
import * as React from 'react'
import { readEvidenceView, writeEvidenceView, type EvidenceView } from '@/lib/bench/evidence-view'
export function useEvidenceView() {
  const [view, setView] = React.useState(() => readEvidenceView(new URLSearchParams(typeof location === 'undefined' ? '' : location.search)))
  React.useEffect(() => {
    const sync = () => setView(readEvidenceView(new URLSearchParams(location.search)))
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])
  const update = (patch: Partial<EvidenceView>) => {
    const url = new URL(location.href)
    // Read the latest committed selection, including consecutive control events.
    const current = readEvidenceView(url.searchParams)
    const next = readEvidenceView(writeEvidenceView(url, { ...current, ...patch }).searchParams)
    setView(next)
    history.replaceState(null, '', writeEvidenceView(new URL(location.href), next))
  }
  return { ...view, update }
}
