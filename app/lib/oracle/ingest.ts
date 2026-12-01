/**
 * Ingestion core shared by the CLI (scripts/oracle) and the staff-only admin
 * route. Takes an already-authorized client: the service role for the CLI, and
 * the service role again in the admin route AFTER a member-token role check.
 */
import type { AppClient } from '@/lib/supabase/server'
import { chunkMarkdown, CHUNKER_VERSION, citationId, normalizeText, sha256Text } from './chunker'
import { scanRestrictedData } from './restricted-scan'
import { createEmbeddings } from './embeddings'
import { loadOracleConfig } from './config'
import { OracleError } from './errors'
import { createHash } from 'node:crypto'

export const SYSTEM_REVIEWER_ID = '00000000-0000-4000-8000-00000000c0de'
export const SYSTEM_AUTHOR_ID = '00000000-0000-4000-8000-00000000a0de'

export const sha256 = (buffer: Buffer | string) => createHash('sha256').update(buffer).digest('hex')

export async function ensureSystemUsers(sb: AppClient) {
  const { error } = await sb.from('users').upsert([
    { id: SYSTEM_AUTHOR_ID, clerk_user_id: 'system:ingestion-author', display_name: 'Ingestion (system)' },
    { id: SYSTEM_REVIEWER_ID, clerk_user_id: 'system:seed-reviewer', display_name: 'Seed reviewer (system)' },
  ], { onConflict: 'clerk_user_id' })
  if (error) throw new OracleError(502, 'SUPABASE_ERROR', `system users: ${error.message}`)
}

export type RegisterArgs = {
  tenantId: string | null
  canonicalKey: string
  title: string
  domain: string
  authority: 'primary' | 'secondary' | 'customer_supplied' | 'synthetic'
  sensitivity: 'public' | 'internal' | 'confidential' | 'customer' | 'restricted'
  versionLabel: string
  content: string
  sourceUrl?: string | null
  effectiveFrom?: string | null
  reviewBy?: string | null
  allowedModes?: string[]
  critical?: boolean
  synthetic?: boolean
  customerVisible?: boolean
  metadata?: Record<string, unknown>
  createdBy?: string | null
}

/** Registers document + version (pending). Idempotent on (document, content hash). */
export async function registerSource(sb: AppClient, a: RegisterArgs): Promise<{ documentId: string; versionId: string; status: string; existed: boolean }> {
  const contentSha = sha256(a.content)
  const normalized = normalizeText(a.content)
  const extractedSha = sha256Text(normalized)
  const { data: doc, error: docError } = await sb.from('source_documents').upsert({ tenant_id: a.tenantId, canonical_key: a.canonicalKey, title: a.title, domain: a.domain, authority: a.authority, sensitivity: a.sensitivity }, { onConflict: 'tenant_id,canonical_key' }).select('id').single()
  if (docError || !doc) throw new OracleError(502, 'SUPABASE_ERROR', `document ${a.canonicalKey}: ${docError?.message}`)
  const { data: existing, error: existingError } = await sb.from('source_versions').select('id,status').eq('document_id', doc.id).eq('content_sha256', contentSha).maybeSingle()
  if (existingError) throw new OracleError(502, 'SUPABASE_ERROR', existingError.message)
  if (existing) return { documentId: doc.id, versionId: existing.id, status: existing.status, existed: true }
  const { data: version, error: vError } = await sb.from('source_versions').insert({
    document_id: doc.id, version_label: a.versionLabel, status: 'pending', source_url: a.sourceUrl ?? null, media_type: 'text/markdown', content_sha256: contentSha, extracted_text_sha256: extractedSha,
    effective_from: a.effectiveFrom ?? null, review_by: a.reviewBy ?? null, allowed_modes: a.allowedModes ?? ['CSM', 'RULES', 'EDUCATION'], customer_visible: a.customerVisible ?? true, critical: a.critical ?? false, synthetic: a.synthetic ?? false,
    metadata: { schema_version: '1.0.0', language: 'en', document_domain: a.domain, authority: a.authority, sensitivity: a.sensitivity, ...(a.metadata || {}) }, created_by: a.createdBy === undefined ? SYSTEM_AUTHOR_ID : a.createdBy,
  }).select('id,status').single()
  if (vError || !version) throw new OracleError(502, 'SUPABASE_ERROR', `version ${a.canonicalKey}@${a.versionLabel}: ${vError?.message}`)
  return { documentId: doc.id, versionId: version.id, status: version.status, existed: false }
}

/** Chunks, embeds and stores a pending/in_review version. Mirrors the vault ingest CLI, step for step. */
export async function ingestVersion(sb: AppClient, versionId: string, content: string): Promise<{ chunks: number; jobId: string }> {
  const config = loadOracleConfig()
  const { data: version, error } = await sb.from('source_versions').select('id,document_id,status,content_sha256,extracted_text_sha256,synthetic,metadata').eq('id', versionId).single()
  if (error || !version) throw new OracleError(404, 'SOURCE_VERSION_NOT_FOUND', `version not found: ${versionId}`)
  if (!['pending', 'in_review'].includes(version.status)) throw new OracleError(409, 'SOURCE_VERSION_IMMUTABLE', `only pending or in-review versions may be ingested (status ${version.status})`)
  const { data: document } = await sb.from('source_documents').select('id,canonical_key,domain,authority,sensitivity').eq('id', version.document_id).single()
  if (!document) throw new OracleError(409, 'SOURCE_DOCUMENT_MISSING', 'source document missing')
  const normalized = normalizeText(content)
  if (!normalized) throw new OracleError(422, 'EMPTY_SOURCE', 'source contains no normalized text')
  const normalizedHash = sha256Text(normalized)
  if (version.extracted_text_sha256 ? normalizedHash !== version.extracted_text_sha256 : sha256(content) !== version.content_sha256) throw new OracleError(422, 'SOURCE_HASH_MISMATCH', 'content does not match the registered hash')
  const findings = scanRestrictedData(normalized)
  if (findings.length) throw new OracleError(422, 'RESTRICTED_DATA_DETECTED', 'Restricted-data screening blocked ingestion', { finding_types: [...new Set(findings.map((f) => f.type))] })
  const { data: job, error: jobError } = await sb.from('ingestion_jobs').insert({ source_version_id: version.id, status: 'running', started_at: new Date().toISOString(), embedding_model: config.embeddingModel, embedding_dimensions: config.embeddingDimensions, parser_version: CHUNKER_VERSION }).select('id').single()
  if (jobError || !job) throw new OracleError(503, 'INGESTION_JOB_ERROR', `ingestion job: ${jobError?.message}`)
  try {
    const chunks = chunkMarkdown(normalized)
    if (!chunks.length) throw new OracleError(422, 'EMPTY_SOURCE', 'chunker produced no content')
    const embeddings: number[][] = []
    for (let i = 0; i < chunks.length; i += 32) embeddings.push(...(await createEmbeddings(config, chunks.slice(i, i + 32).map((c) => c.content))))
    const { error: deleteError } = await sb.from('source_chunks').delete().eq('source_version_id', version.id)
    if (deleteError) throw new OracleError(502, 'SUPABASE_ERROR', `chunk replacement: ${deleteError.message}`)
    const records = chunks.map((chunk, index) => ({
      source_version_id: version.id, chunk_index: chunk.chunkIndex, citation_id: citationId(version.id, chunk.chunkIndex), heading_path: chunk.headingPath, locator: chunk.locator, content: chunk.content, token_count: chunk.tokenCountEstimate,
      metadata: { schema_version: '1.0.0', parser_version: CHUNKER_VERSION, content_sha256: chunk.contentSha256, normalized_document_sha256: normalizedHash, document_domain: document.domain, authority: document.authority, sensitivity: document.sensitivity, canonical_key: document.canonical_key, synthetic: version.synthetic, ...(version.metadata as object) },
      embedding_model: config.embeddingModel, embedding_dimensions: config.embeddingDimensions, embedding: JSON.stringify(embeddings[index]),
    }))
    for (let i = 0; i < records.length; i += 50) {
      const { error: insError } = await sb.from('source_chunks').insert(records.slice(i, i + 50))
      if (insError) throw new OracleError(502, 'SUPABASE_ERROR', `chunk insert: ${insError.message}`)
    }
    if (version.status === 'pending') {
      const { error: transitionError } = await sb.from('source_versions').update({ status: 'in_review' }).eq('id', version.id).eq('status', 'pending').select('id').single()
      if (transitionError) throw new OracleError(502, 'SUPABASE_ERROR', `source review transition: ${transitionError.message}`)
    }
    const { error: completionError } = await sb.from('ingestion_jobs').update({ status: 'succeeded', finished_at: new Date().toISOString(), chunk_count: records.length }).eq('id', job.id)
    if (completionError) throw new OracleError(502, 'SUPABASE_ERROR', `ingestion completion: ${completionError.message}`)
    return { chunks: records.length, jobId: job.id }
  } catch (err) {
    await sb.from('ingestion_jobs').update({ status: 'failed', finished_at: new Date().toISOString(), error_code: err instanceof OracleError ? err.code : 'INGEST_FAILED', error_message: String((err as Error).message).slice(0, 1000) }).eq('id', job.id)
    throw err
  }
}

/** Immutable approval record, then the status flip. Reviewer must differ from the author (enforced by 0008). */
export async function approveVersion(sb: AppClient, versionId: string, reviewerId: string, rationale: string, role = 'compliance') {
  const { error: apError } = await sb.from('source_approvals').insert({ source_version_id: versionId, decision: 'approve', reviewer_user_id: reviewerId, review_role: role, rationale })
  if (apError) throw new OracleError(502, 'SUPABASE_ERROR', `approval: ${apError.message}`)
  const { error } = await sb.from('source_versions').update({ status: 'approved', approved_at: new Date().toISOString(), approved_by: reviewerId }).eq('id', versionId)
  if (error) throw new OracleError(502, 'SUPABASE_ERROR', `approve ${versionId}: ${error.message}`)
}
