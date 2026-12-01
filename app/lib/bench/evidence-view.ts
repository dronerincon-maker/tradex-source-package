import { SYS, SYS_KEYS, type SysKey, type PlatKey, type Cost, type Side } from './evidence'
export const DETAIL_TABS = ['analyzer', 'trades', 'verify', 'source', 'related'] as const
export type DetailTab = typeof DETAIL_TABS[number]
export type EvidenceView = { sys: SysKey; plat: PlatKey; cost: Cost; side: Side; tab: DetailTab; compare: boolean }
export function readEvidenceView(params: URLSearchParams): EvidenceView {
  const sys = SYS_KEYS.find(k => k === params.get('system')) ?? 'orb41'
  return { sys, plat: params.get('platform') === 'ts' && SYS[sys].ts ? 'ts' : 'nt', cost: params.get('cost') === 'nocomm' ? 'nocomm' : 'comm', side: params.get('side') === 'long' ? 'long' : params.get('side') === 'short' ? 'short' : 'all', tab: DETAIL_TABS.find(k => k === params.get('detail')) ?? 'analyzer', compare: params.get('compare') !== '0' }
}
export function writeEvidenceView(url: URL, state: EvidenceView): URL {
  const next = new URL(url)
  const values = { view: 'evidence-bench', system: state.sys, platform: state.plat, cost: state.cost, side: state.side, detail: state.tab, compare: state.compare ? '1' : '0' }
  for (const [key, value] of Object.entries(values)) next.searchParams.set(key, value)
  return next
}
