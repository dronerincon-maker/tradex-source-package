'use client'

/** Browser-side client for the Prop Oracle routes. Same-origin; Clerk cookies carry the session. */
export type OracleMode = 'CSM' | 'RULES' | 'EDUCATION'
export type Citation = { citation_id: string; title: string; source_version_id: string; locator: string; effective_from: string | null; effective_to: string | null; review_by: string | null; url: string | null; synthetic: boolean; domain: string; authority: string }
export type Calculation = { name: string; formula: string; inputs: Record<string, unknown>; result: unknown; unit: string | null; state: string; rule_key?: string; rule_name?: string; locator?: string }
export type NextAction = { type: 'view_source' | 'contact_support' | 'open_support_case' | 'continue_onboarding'; label: string; requires_confirmation: boolean }
export type OracleAnswer = {
  trace_id: string; answer_id: string; tenant_id: string; mode: string; status: 'supported' | 'limited' | 'abstained' | 'refused'; answer: string
  claims: { text: string; citation_ids: string[] }[]; calculations: Calculation[]; citations: Citation[]; limitations: string[]; next_actions: NextAction[]
  escalation: { recommended: boolean; reason: string | null }; model: { provider: string; name: string }; latency_ms: number
}
export type OracleMe = {
  user_id: string; name: string | null; email: string | null; tenant: { tenant_id: string; tenant_slug: string; tenant_name: string; role: string }; memberships: { tenant_id: string; tenant_name: string; role: string }[]
  allowed_modes: string[]; firms: { id: string; slug: string; name: string; status: string }[]
  accounts: { id: string; firm_id: string | null; account_type: string | null; phase: string | null; status: string; created_at: string }[]
  snapshots: { id: string; account_id: string; captured_at: string; source_type: string; currency: string | null; balance: number | null; equity: number | null; daily_pnl: number | null; trailing_drawdown_level: number | null; open_positions_count: number | null; synthetic: boolean }[]
  health: Record<string, unknown> | null; freshness_seconds: number
}
export type OracleFailure = { code: string; message: string; details?: unknown }

export class OracleRequestError extends Error {
  code: string; status: number; details?: unknown
  constructor(status: number, failure: OracleFailure) { super(failure.message); this.code = failure.code; this.status = status; this.details = failure.details }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) } })
  const text = await res.text()
  let body: unknown = null
  try { body = text ? JSON.parse(text) : null } catch { body = null }
  if (!res.ok) {
    const failure = (body as { error?: OracleFailure })?.error || { code: `HTTP_${res.status}`, message: res.statusText || 'Request failed' }
    throw new OracleRequestError(res.status, failure)
  }
  return body as T
}

export const oracle = {
  publicQuery: (body: { mode: OracleMode; question: string }) => call<OracleAnswer>('/api/voice/knowledge', { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(12000) }),
  me: () => call<OracleMe>('/api/oracle/v1/me'),
  query: (body: { mode: OracleMode; question: string; filters?: Record<string, string | null>; account_snapshot_id?: string | null; conversation_id?: string | null }) => call<OracleAnswer>('/api/oracle/v1/query', { method: 'POST', body: JSON.stringify(body) }),
  feedback: (body: { answer_id: string; rating: 'helpful' | 'not_helpful' | 'incorrect' | 'outdated' | 'unsafe'; comment?: string | null }) => call<{ feedback_id: string; escalated: boolean }>('/api/oracle/v1/feedback', { method: 'POST', body: JSON.stringify(body) }),
  previewAction: (body: { answer_id: string; action_type: NextAction['type'] | 'request_source_review' | 'request_onboarding_help' | 'request_access_review'; parameters: Record<string, unknown> }) => call<{ action_id: string; status: string; preview: string; expires_at: string }>('/api/oracle/v1/actions/preview', { method: 'POST', body: JSON.stringify(body), headers: { 'Idempotency-Key': crypto.randomUUID() } }),
  confirmAction: (actionId: string) => call<{ action_id: string; status: string; external_reference: string | null }>(`/api/oracle/v1/actions/${actionId}/confirm`, { method: 'POST', body: JSON.stringify({ confirmation: true }), headers: { 'Idempotency-Key': crypto.randomUUID() } }),
  createAccount: (body: { label: string; firm_id?: string | null; account_type?: string | null; phase?: string | null }) => call<{ id: string; label: string }>('/api/oracle/v1/accounts', { method: 'POST', body: JSON.stringify(body) }),
  createSnapshot: (body: Record<string, unknown>) => call<{ id: string; captured_at: string }>('/api/oracle/v1/snapshots', { method: 'POST', body: JSON.stringify(body) }),
  rules: () => call<RulesLibrary>('/api/oracle/v1/rules'),
  sources: () => call<SourcesAdmin>('/api/oracle/admin/sources'),
  reviewSource: (body: { source_version_id: string; decision: 'approve' | 'reject'; rationale: string; role: string }) => call<{ ok: true; status: string }>('/api/oracle/admin/sources', { method: 'POST', body: JSON.stringify(body) }),
  ingest: (body: { source_version_id?: string; register?: Record<string, unknown>; content: string }) => call<{ version_id: string; chunks: number; status: string }>('/api/oracle/admin/ingest', { method: 'POST', body: JSON.stringify(body) }),
}

export type RulesLibrary = {
  firms: { id: string; slug: string; name: string; official_domain: string | null; status: string }[]
  snapshots: { id: string; firm_id: string; account_type: string; phase: string; status: string; effective_from: string; effective_to: string | null; timezone: string; currency: string | null; source_version_id: string; review_by: string | null; source_url: string | null; rules: { rule_key: string; name: string; rule_type: string; value_numeric: number | null; value_numeric_secondary: number | null; value_boolean: boolean | null; value_text: string | null; unit: string | null; window: string | null; instrument_scope: string[]; locator: string }[] }[]
}
export type SourcesAdmin = {
  role: string
  versions: { id: string; document_id: string; canonical_key: string; title: string; domain: string; authority: string; sensitivity: string; version_label: string; status: string; critical: boolean; synthetic: boolean; customer_visible: boolean; allowed_modes: string[]; effective_from: string | null; review_by: string | null; approved_at: string | null; source_url: string | null; content_sha256: string; created_at: string; chunk_count: number; last_job: { status: string; finished_at: string | null; error_message: string | null } | null }[]
  health: Record<string, unknown> | null
}

export const MODE_LABEL: Record<OracleMode, string> = { CSM: 'Product & setup', RULES: 'Firm rules', EDUCATION: 'Concepts' }
export const STATUS_LABEL: Record<OracleAnswer['status'], string> = { supported: 'Supported', limited: 'Limited', abstained: 'Abstained', refused: 'Refused' }
