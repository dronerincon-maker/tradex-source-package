'use client'

import * as React from 'react'

export type WorkspaceTheme = 'light' | 'dark'
const STORAGE_KEY = 'txl-workspace-theme'
const ThemeContext = React.createContext<{ theme: WorkspaceTheme; toggleTheme: () => void }>({ theme: 'light', toggleTheme: () => {} })

export function WorkspaceThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = React.useState<WorkspaceTheme>('light')
  const [ready, setReady] = React.useState(false)
  React.useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved === 'light' || saved === 'dark') setTheme(saved)
    } catch { /* Storage can be unavailable; theme switching still works in memory. */ }
    setReady(true)
    const sync = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && (event.newValue === 'light' || event.newValue === 'dark')) setTheme(event.newValue)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light'
    setTheme(next)
    try { localStorage.setItem(STORAGE_KEY, next) } catch { /* Optional persistence. */ }
  }
  // Resolve the preference before mounting the workspace and chart renderers.
  if (!ready) return <div className="tx-app tx-loading" data-theme="light" role="status">Opening your workspace…</div>
  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>
}

export const useWorkspaceTheme = () => React.useContext(ThemeContext)
