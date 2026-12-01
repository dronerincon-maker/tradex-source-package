import { randomUUID } from 'node:crypto'
import type { AppClient } from '@/lib/supabase/server'
import type { OracleAnswer } from './answer-schema'
import { citationIdsUsed, validateAnswer } from './answer-validator'
import { calculateRuleStates, type Calculation, type RuleLike } from './calculators'
import type { OracleConfig } from './config'
import { many, one, rpc } from './db'
import { createEmbeddings } from './embeddings'
import { OracleError } from './errors'
import { createStructuredAnswer } from './llm'
import { policyGate } from './policy'
import { buildUserPrompt, type EvidenceRecord, type EvidenceRow } from './prompt'
import { validateQueryRequest, type QueryRequest } from './validation'
import { resolveTenant, type Membership } from './membership'
import type { Viewer } from '@/lib/auth/server'

export type Citation = { citation_id: string; title: string; source_version_id: string; locator: string; effective_from: string | null; effective_to: string | null; review_by: string | null; url: string | null; synthetic: boolean; domain: string; authority: string }

export type OracleResponse = {
  trace_id: string
  answer_id: string
  tenant_id: string
  mode: string
  status: OracleAnswer['status']
  answer: string
  claims: OracleAnswer['claims']
  calculations: Calculation[]
  citations: Citation[]
  limitations: string[]
  next_actions: OracleAnswer['next_actions']
  escalation: OracleAnswer['escalation']
  model: { provider: string; name: string }
  latency_ms: number
}

function abstention(directAnswer: string, reason: string, escalation = true): OracleAnswer {
  return {
    status: 'abstained', direct_answer: directAnswer, claims: [], calculation_references: [], limitations: [reason],
    next_actions: [{ type: 'contact_support', label: 'Ask support to verify the source', requires_confirmation: false }],
    escalation: { recommended: escalation, reason: escalation ? reason : null },
  }
}

function detectCriticalConflict(evidence: EvidenceRow[]): { key: string; versions: string[] } | null {
  const groups = new Map<string, Set<string>>()
  for (const row of evidence.filter((r) => r.critical)) {
    const key = `${row.domain}:${row.title}`.toLowerCase()
    if (!groups.has(key)) groups.set(key, new Set())
    groups.get(key)!.add(row.source_version_id)
  }
  for (const [key, versions] of groups) if (versions.size > 1) return { key, versions: [...versions] }
  return null
}

const findCriticalFreshnessFailure = (evidence: EvidenceRow[]) => evidence.find((row) => row.critical && !row.review_by) || null

type StructuredRecords = { product_offers: unknown[]; firm_rules: RuleLike[]; algorithm_versions: unknown[]; evidence_packages: unknown[] }

function matchingSourceRows<T extends { source_version_id?: string | null }>(rows: T[], ids: Set<string>): T[] {
  return rows.filter((row) => row.source_version_id && ids.has(row.source_version_id))
}

async function loadStructuredRecords(sb: AppClient, request: QueryRequest, tenantId: string, evidence: EvidenceRow[]): Promise<StructuredRecords> {
  const sourceIds = new Set(evidence.map((row) => row.source_version_id))
  const result: StructuredRecords = { product_offers: [], firm_rules: [], algorithm_versions: [], evidence_packages: [] }
  if (request.filters.product_slug) {
    const offers = await many<{ source_version_id: string | null }>(sb.from('product_offers').select('id,slug,name,status,billing_currency,monthly_display_amount,billing_interval,billed_amount,pif_amount,pif_method_policy,seat_cap,effective_from,effective_to,source_version_id').eq('slug', request.filters.product_slug).limit(1))
    result.product_offers = matchingSourceRows(offers, sourceIds)
  }
  if (request.filters.firm_slug && request.filters.account_type && request.filters.phase) {
    const rules = (await rpc<RuleLike[]>(sb, 'get_current_firm_rules', { p_tenant_id: tenantId, p_firm_slug: request.filters.firm_slug, p_account_type: request.filters.account_type, p_phase: request.filters.phase, p_require_fresh: true })) || []
    result.firm_rules = matchingSourceRows(rules, sourceIds)
  }
  if (request.filters.algorithm_slug) {
    const algorithm = await one<{ id: string }>(sb.from('algorithms').select('id,slug,name,status,customer_visible,instrument_scope').eq('slug', request.filters.algorithm_slug).limit(1))
    if (algorithm) {
      const versions = await many<{ id: string; source_version_id: string | null }>(sb.from('algorithm_versions').select('id,algorithm_id,version_label,status,source_version_id,artifact_sha256,valid_from,valid_to').eq('algorithm_id', algorithm.id).eq('status', 'active').limit(10))
      result.algorithm_versions = matchingSourceRows(versions, sourceIds)
      for (const version of result.algorithm_versions as { id: string }[]) {
        const packages = await many<{ source_version_id: string | null }>(sb.from('evidence_packages').select('id,algorithm_version_id,source_version_id,package_version,status,data_vendor,dataset_name,dataset_version,period_start,period_end,timezone,session_definition,commission_model,slippage_model,fill_model,parameter_manifest,limitations').eq('algorithm_version_id', version.id).eq('status', 'approved').limit(20))
        result.evidence_packages.push(...matchingSourceRows(packages, sourceIds))
      }
    }
  }
  return result
}

async function loadCalculations(sb: AppClient, config: OracleConfig, request: QueryRequest, tenantId: string, records: StructuredRecords): Promise<{ calculations: Calculation[]; limitations: string[] }> {
  if (!request.accountSnapshotId) return { calculations: [], limitations: [] }
  const snapshot = await one<{ id: string; captured_at: string; synthetic: boolean; currency: string | null; [k: string]: unknown }>(sb.from('account_snapshots').select('id,account_id,tenant_id,captured_at,received_at,source_type,currency,balance,equity,daily_pnl,trailing_drawdown_level,open_positions_count,synthetic').eq('id', request.accountSnapshotId).eq('tenant_id', tenantId).limit(1))
  if (!snapshot) return { calculations: [], limitations: ['The requested account snapshot is missing or unauthorized.'] }
  if (snapshot.synthetic) return { calculations: [], limitations: ['Synthetic account snapshots cannot support customer-facing calculations.'] }
  const capturedAt = Date.parse(snapshot.captured_at)
  const ageSeconds = Number.isFinite(capturedAt) ? Math.max(0, (Date.now() - capturedAt) / 1000) : Number.POSITIVE_INFINITY
  if (ageSeconds > config.accountFreshnessSeconds) return { calculations: [], limitations: [`The account snapshot is older than the ${config.accountFreshnessSeconds}-second freshness policy.`] }
  if (records.firm_rules.length === 0) return { calculations: [], limitations: ['No current approved firm-rule record matched the selected firm, account type, phase, and retrieved evidence.'] }
  return calculateRuleStates(snapshot, records.firm_rules)
}

type PersistArgs = { sb: AppClient; traceId: string; tenantId: string; request: QueryRequest; answer: OracleAnswer; modelProvider: string; modelName: string; modelRequestId: string | null; config: OracleConfig; latencyMs: number; citations: string[]; calculations: Calculation[] }

async function persistAnswer(a: PersistArgs): Promise<string> {
  const result = await rpc<string>(a.sb, 'persist_oracle_answer', {
    p_trace_id: a.traceId, p_tenant_id: a.tenantId, p_conversation_id: a.request.conversationId, p_mode: a.request.mode, p_question: a.request.question,
    p_status: a.answer.status, p_answer_text: a.answer.direct_answer, p_structured_answer: a.answer, p_model_provider: a.modelProvider, p_model_name: a.modelName,
    p_model_request_id: a.modelRequestId, p_prompt_version: a.config.promptVersion, p_retrieval_version: a.config.retrievalVersion, p_latency_ms: a.latencyMs,
    p_citation_ids: a.citations, p_calculations: a.calculations,
  })
  if (typeof result !== 'string') throw new OracleError(503, 'AUDIT_UNAVAILABLE', 'Atomic answer persistence failed')
  return result
}

function envelope(a: { traceId: string; answerId: string; tenantId: string; request: QueryRequest; answer: OracleAnswer; evidence: EvidenceRecord[]; calculations: Calculation[]; model: { provider: string; name: string }; latencyMs: number }): OracleResponse {
  const used = new Set(citationIdsUsed(a.answer))
  return {
    trace_id: a.traceId, answer_id: a.answerId, tenant_id: a.tenantId, mode: a.request.mode, status: a.answer.status, answer: a.answer.direct_answer, claims: a.answer.claims, calculations: a.calculations,
    citations: a.evidence.filter((row) => used.has(row.citation_id)).map((row) => ({ citation_id: row.citation_id, title: row.title, source_version_id: row.source_version_id, locator: row.locator, effective_from: row.effective_from, effective_to: row.effective_to, review_by: row.review_by, url: row.source_url, synthetic: row.synthetic, domain: row.domain, authority: row.authority })),
    limitations: a.answer.limitations, next_actions: a.answer.next_actions, escalation: a.answer.escalation, model: a.model, latency_ms: a.latencyMs,
  }
}

/**
 * The query pipeline, in the vault's order: validate → policy gate → embed →
 * hybrid_search (RLS-scoped) → freshness gate → conflict gate → structured
 * records → deterministic calculations → Claude structured answer → validator
 * (one correction pass) → atomic persistence with audit → envelope.
 */
export async function answerOracleQuery(config: OracleConfig, sb: AppClient, viewer: Viewer, rawBody: unknown, opts: { includeSynthetic?: boolean } = {}): Promise<OracleResponse> {
  const startedAt = Date.now()
  const traceId = randomUUID()
  const request = validateQueryRequest(rawBody, config.allowedModes)
  const { membership } = await resolveTenant(sb, viewer, request.tenantId)
  const tenantId = membership.tenant_id

  const deterministic = (answer: OracleAnswer, modelName: string) => async () => {
    const answerId = await persistAnswer({ sb, traceId, tenantId, request, answer, modelProvider: 'deterministic', modelName, modelRequestId: null, config, latencyMs: Date.now() - startedAt, citations: [], calculations: [] })
    return envelope({ traceId, answerId, tenantId, request, answer, evidence: [], calculations: [], model: { provider: 'deterministic', name: modelName }, latencyMs: Date.now() - startedAt })
  }

  const refusal = policyGate(request.question, request.mode)
  if (refusal) return deterministic(refusal, 'policy-gate-v1.0.0')()

  const [queryEmbedding] = await createEmbeddings(config, [request.question])
  const evidence = (await rpc<EvidenceRow[]>(sb, 'hybrid_search', {
    p_tenant_id: tenantId, p_query_text: request.question, p_query_embedding: queryEmbedding, p_mode: request.mode, p_match_count: config.maxRetrievalResults,
    p_domain: request.filters.domain, p_require_fresh: config.requireFreshSources, p_include_synthetic: Boolean(opts.includeSynthetic), p_full_text_weight: 1.0, p_semantic_weight: 1.0, p_rrf_k: 50,
  })) || []

  if (evidence.length === 0) return deterministic(abstention('I don’t have a current approved source that supports an answer, so I won’t guess.', 'No authorized, approved, current evidence matched the request.'), 'evidence-gate-v1.0.0')()
  const freshnessFailure = findCriticalFreshnessFailure(evidence)
  if (freshnessFailure) return deterministic(abstention('A critical source lacks a required review date, so I can’t present it as current.', `Critical source requires review: ${freshnessFailure.title}`), 'freshness-gate-v1.0.0')()
  const conflict = detectCriticalConflict(evidence)
  if (conflict) return deterministic(abstention('Two current critical source versions conflict, so I’m abstaining rather than choosing one.', `Critical source conflict: ${conflict.key}`), 'conflict-gate-v1.0.0')()

  const structuredRecords = await loadStructuredRecords(sb, request, tenantId, evidence)
  const { calculations, limitations: calculationLimitations } = await loadCalculations(sb, config, request, tenantId, structuredRecords)
  const { prompt, selectedEvidence } = buildUserPrompt({ mode: request.mode, question: request.question, filters: request.filters, structuredRecords, calculations, evidence, maxContextCharacters: config.maxContextCharacters })

  let generated = await createStructuredAnswer(config, { userPrompt: prompt })
  let answer = generated.output
  let validationErrors = validateAnswer({ answer, evidence: selectedEvidence, calculations, question: request.question })
  if (validationErrors.length) {
    generated = await createStructuredAnswer(config, { userPrompt: prompt, correction: validationErrors.join('\n') })
    answer = generated.output
    validationErrors = validateAnswer({ answer, evidence: selectedEvidence, calculations, question: request.question })
  }
  if (validationErrors.length) throw new OracleError(502, 'ANSWER_VALIDATION_FAILED', 'The generated answer failed evidence validation', { validation_errors: validationErrors })

  if (answer.status === 'supported' && !selectedEvidence.some((row) => row.authority === 'primary')) {
    answer = { ...answer, status: 'limited', limitations: [...answer.limitations, 'The available evidence is approved but does not include a primary source.'] }
  }
  if (calculationLimitations.length) answer = { ...answer, limitations: [...answer.limitations, ...calculationLimitations] }
  if (selectedEvidence.some((row) => row.synthetic)) answer = { ...answer, limitations: [...answer.limitations, 'This answer used synthetic development fixtures and is not customer evidence.'] }

  const model = { provider: 'anthropic', name: config.reasoningModel }
  const answerId = await persistAnswer({ sb, traceId, tenantId, request, answer, modelProvider: model.provider, modelName: model.name, modelRequestId: generated.requestId, config, latencyMs: Date.now() - startedAt, citations: citationIdsUsed(answer), calculations })
  return envelope({ traceId, answerId, tenantId, request, answer, evidence: selectedEvidence, calculations, model, latencyMs: Date.now() - startedAt })
}

export type { Membership }
