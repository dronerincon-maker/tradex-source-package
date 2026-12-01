'use client'

import { useEffect, useRef, useState } from 'react'
import { initial, localDate, newWorkspace, parseSaved, type Saved, type WorkspaceConfig } from './member-data'

type Mode = 'demo' | 'personal'
const keys = { demo: 'txl-member-v1', personal: 'txl-member-personal-v1' }
function read(mode: Mode): Saved | null {
  const raw = localStorage.getItem(keys[mode])
  if (!raw) return null
  const parsed = parseSaved(JSON.parse(raw))
  if (!parsed) throw new Error('Saved workspace could not be read. Its stored copy has been preserved. Export any visible journal before changing browsers.')
  return parsed
}
function prepareSession(data: Saved): Saved {
  if (data.sessionDate && data.sessionDate !== localDate()) return { ...data, sessionDate: localDate(), checks: [false, false, false, false], mood: '', focus: '' }
  return { ...data, sessionDate: localDate() }
}

export type SyncState = 'local' | 'loading' | 'synced' | 'saving' | 'error'

/**
 * Workspace state. localStorage is always the fast path; when the platform is
 * configured and the member is signed in, the same document is mirrored to
 * app.workspace_state (RLS-scoped) and the server copy wins on first load.
 */
export function useMemberWorkspace(serverSync: boolean) {
  const [data, setData] = useState<Saved>(initial)
  const [mode, setMode] = useState<Mode>('demo')
  const [ready, setReady] = useState(false)
  const [storageError, setStorageError] = useState('')
  const [writeBlocked, setWriteBlocked] = useState(false)
  const [sync, setSync] = useState<SyncState>(serverSync ? 'loading' : 'local')
  const [serverName, setServerName] = useState<string | null>(null)
  const skipNextSave = useRef(true)
  useEffect(() => {
    try {
      const savedMode = localStorage.getItem('txl-member-mode') === 'personal' ? 'personal' : 'demo'
      const saved = read(savedMode)
      if (saved) { setData(prepareSession(saved)); setMode(savedMode) } else setData(prepareSession(initial))
    } catch (error) {
      setWriteBlocked(true)
      setStorageError(error instanceof Error ? error.message : 'Browser storage is unavailable. Changes will last only for this visit.')
    }
    if (!serverSync) { setReady(true); return }
    let live = true
    fetch('/api/workspace').then(async (r) => {
      if (!live) return
      if (r.status === 404) { setSync('local'); return }
      if (!r.ok) { setSync('error'); return }
      const body = (await r.json()) as { name: string | null; state: { mode: Mode; data: unknown } | null }
      setServerName(body.name)
      if (body.state) {
        const parsed = parseSaved(body.state.data)
        if (parsed) { skipNextSave.current = true; setData(prepareSession(parsed)); setMode(body.state.mode === 'demo' ? 'demo' : 'personal') }
      }
      setSync('synced')
    }).catch(() => { if (live) setSync('error') }).finally(() => { if (live) setReady(true) })
    return () => { live = false }
  }, [serverSync])
  useEffect(() => {
    if (!ready || writeBlocked) return
    try { localStorage.setItem(keys[mode], JSON.stringify(data)); localStorage.setItem('txl-member-mode', mode) }
    catch { setStorageError('Changes could not be saved to this browser. Export a journal backup before leaving.'); setWriteBlocked(true) }
  }, [data, mode, ready, writeBlocked])
  useEffect(() => {
    if (!ready || !serverSync || sync === 'local') return
    if (skipNextSave.current) { skipNextSave.current = false; return }
    setSync('saving')
    const timer = setTimeout(() => {
      fetch('/api/workspace', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode, data }) })
        .then((r) => setSync(r.ok ? 'synced' : 'error')).catch(() => setSync('error'))
    }, 800)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, mode, ready, serverSync])
  useEffect(() => {
    if (!ready) return
    const timer = setInterval(() => setData(d => d.sessionDate === localDate() ? d : prepareSession(d)), 60000)
    return () => clearInterval(timer)
  }, [ready])
  function switchMode(next: Mode) {
    if (next === mode) return true
    try {
      const saved = read(next)
      if (!saved && next === 'personal') return false
      setData(prepareSession(saved ?? initial)); setMode(next); setStorageError(''); setWriteBlocked(false)
      return true
    } catch { setStorageError('That saved workspace could not be opened. The stored copy has been preserved.'); return true }
  }
  function createWorkspace(config: WorkspaceConfig) {
    let previous: Saved | null = null
    try { previous = read('personal') } catch { previous = null }
    const next = previous ? { ...previous, ...config } : newWorkspace(config)
    setData(prepareSession(next)); setMode('personal'); setWriteBlocked(false); setStorageError('')
  }
  return { data, setData, mode, ready, switchMode, createWorkspace, storageError, sync, serverName }
}
