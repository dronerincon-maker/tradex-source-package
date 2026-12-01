'use client'
import * as React from 'react'

export const PAGES = ['Overview', 'Signal Room', 'Trade journal', 'Playbooks', 'Risk simulator', 'Psychology', 'Prop Oracle', 'Accounts', 'Firm rules', 'Learn', 'AI Hedge Fund', 'Quant Lab', 'Evidence bench', 'Backtest bench', 'QuantMuse', 'Sources', 'Settings'] as const
export type Page = typeof PAGES[number]
export const slug = (page: Page) => page.toLowerCase().replaceAll(' ', '-')
const readPage = (): Page => {
  if (typeof window === 'undefined') return 'Overview'
  const view = new URL(location.href).searchParams.get('view')
  // Preserve bookmarked links after the product rename.
  if (view === 'prop-glitch') return 'Prop Oracle'
  return PAGES.find(p => slug(p) === view) ?? 'Overview'
}

export function useWorkspaceNavigation() {
  const [page, setPage] = React.useState<Page>(readPage)
  React.useEffect(() => {
    const url = new URL(location.href)
    if (url.searchParams.get('view') === 'prop-glitch') {
      url.searchParams.set('view', 'prop-oracle')
      history.replaceState(null, '', url)
    }
    const onPop = () => setPage(readPage())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  const pageRef = React.useRef(page)
  pageRef.current = page
  // pushState runs in the event handler, never inside a state updater: React runs
  // updaters during render, and pushState would then update Next's router mid-render.
  const navigate = React.useCallback((next: Page) => {
    if (next !== pageRef.current) {
      const url = new URL(location.href)
      url.searchParams.set('view', slug(next))
      history.pushState(null, '', url)
    }
    setPage(next)
    requestAnimationFrame(() => {
      document.getElementById('workspace-heading')?.focus({ preventScroll: true })
      window.scrollTo({ top: 0, behavior: 'instant' })
    })
  }, [])
  return { page, navigate }
}
