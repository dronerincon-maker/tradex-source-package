import { validateSnapshot, type Receipt, type Scenario } from './model'

export const EVIDENCE_KEY = 'tradex-signal-room-evidence-v1'
export const EVIDENCE_EVENT = 'tradex-signal-room-evidence-updated'
export type WorkspaceRiskContext = {
  budget: number
  lossBuffer: number
  demo: boolean
}

export function applyWorkspaceRisk(scenario: Scenario, context: WorkspaceRiskContext): Scenario {
  if (!Number.isFinite(context.budget) || context.budget <= 0 || !Number.isFinite(context.lossBuffer)) {
    throw new Error('Set a positive planned risk and a valid static loss floor in Workspace first.')
  }
  return { ...scenario, budget: context.budget, lossBuffer: Math.max(0, context.lossBuffer) }
}

// Browser-local receipts are untrusted input, including after a manual import.
export function readEvidence(raw: string | null): Receipt[] {
  if (!raw || raw.length > 4_000_000) return []
  try {
    const values: unknown = JSON.parse(raw)
    if (!Array.isArray(values)) return []
    return values.slice(0, 20).flatMap(value => {
      try {
        const r = value as Receipt
        if (!r || typeof r.id !== 'string' || typeof r.title !== 'string' || typeof r.notes !== 'string'
          || typeof r.createdAt !== 'string' || !Number.isFinite(Date.parse(r.createdAt))) return []
        const s = r.scenario
        if (!s || !['long', 'short'].includes(s.side)
          || ![s.entry, s.stop, s.target, s.budget, s.pointValue, s.cost, s.lossBuffer].every(Number.isFinite)) return []
        return [{ ...r, title: r.title.slice(0, 160), notes: r.notes.slice(0, 4000), snapshot: validateSnapshot(r.snapshot) }]
      } catch { return [] }
    })
  } catch { return [] }
}

// A futures/crypto symbol must never silently become a US-equity mandate ticker.
// Imported evidence stays review-only, even if its file claims a desktop source.
export function mandateTicker(receipt: Receipt): string | null {
  if (receipt.snapshot.source !== 'desktop') return null
  const match = /^(?:NASDAQ|NYSE|AMEX|BATS):([A-Z]{1,5}(?:[.-][A-Z])?)$/.exec(receipt.snapshot.symbol)
  return match?.[1] ?? null
}
