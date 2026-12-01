import { OracleError } from './errors'

/** Ported from the vault's config.mjs. Reasoning moved to Claude; embeddings stay on OpenAI (schema is vector(1536)). */
export const DEFAULT_REASONING_MODEL = 'claude-opus-4-8'
export const DEFAULT_EMBEDDING_MODEL = 'text-embedding-3-small'
export const EMBEDDING_DIMENSIONS = 1536
export const PROMPT_VERSION = 'prop-oracle-system-v1.1.0-claude'
export const RETRIEVAL_VERSION = 'hybrid-rrf-v1.0.0'

export type OracleMode = 'CSM' | 'RULES' | 'EDUCATION' | 'ADVISORY'

export type OracleConfig = Readonly<{
  reasoningModel: string
  embeddingModel: string
  embeddingDimensions: number
  environment: string
  promptVersion: string
  retrievalVersion: string
  maxRetrievalResults: number
  maxContextCharacters: number
  requireFreshSources: boolean
  accountFreshnessSeconds: number
  allowedModes: OracleMode[]
  supportWebhookUrl: string | null
  supportWebhookSecret: string | null
  includeSyntheticForStaff: boolean
}>

function positiveInteger(name: string, fallback: number): number {
  const raw = process.env[name]?.trim()
  const value = raw ? Number(raw) : fallback
  if (!Number.isInteger(value) || value <= 0) throw new OracleError(500, 'CONFIGURATION_ERROR', `${name} must be a positive integer`)
  return value
}
function booleanValue(name: string, fallback: boolean): boolean {
  const raw = process.env[name]?.trim().toLowerCase()
  if (!raw) return fallback
  if (raw === 'true') return true
  if (raw === 'false') return false
  throw new OracleError(500, 'CONFIGURATION_ERROR', `${name} must be true or false`)
}
function csv(name: string, fallback: string): string[] {
  return (process.env[name]?.trim() || fallback).split(',').map((v) => v.trim()).filter(Boolean)
}

export function loadOracleConfig(): OracleConfig {
  const embeddingDimensions = positiveInteger('EMBEDDING_DIMENSIONS', EMBEDDING_DIMENSIONS)
  if (embeddingDimensions !== EMBEDDING_DIMENSIONS) {
    throw new OracleError(500, 'CONFIGURATION_ERROR', `This database release requires EMBEDDING_DIMENSIONS=${EMBEDDING_DIMENSIONS}`)
  }
  const production = process.env.NODE_ENV === 'production' || process.env.ORACLE_ENVIRONMENT === 'production'
  if (production && (!booleanValue('ORACLE_REQUIRE_FRESH_SOURCES', true) || booleanValue('ORACLE_INCLUDE_SYNTHETIC_FOR_STAFF', false))) {
    throw new OracleError(500, 'CONFIGURATION_ERROR', 'Production requires fresh sources and excludes synthetic retrieval')
  }
  const modes = csv('ORACLE_ALLOWED_MODES', 'CSM,RULES,EDUCATION').filter((m): m is OracleMode => ['CSM', 'RULES', 'EDUCATION', 'ADVISORY'].includes(m))
  return Object.freeze({
    reasoningModel: process.env.ORACLE_REASONING_MODEL?.trim() || DEFAULT_REASONING_MODEL,
    embeddingModel: process.env.OPENAI_EMBEDDING_MODEL?.trim() || DEFAULT_EMBEDDING_MODEL,
    embeddingDimensions,
    environment: production ? 'production' : process.env.ORACLE_ENVIRONMENT?.trim() || 'development',
    promptVersion: process.env.ORACLE_PROMPT_VERSION?.trim() || PROMPT_VERSION,
    retrievalVersion: process.env.ORACLE_RETRIEVAL_VERSION?.trim() || RETRIEVAL_VERSION,
    maxRetrievalResults: positiveInteger('ORACLE_MAX_RETRIEVAL_RESULTS', 12),
    maxContextCharacters: positiveInteger('ORACLE_MAX_CONTEXT_CHARACTERS', 36000),
    requireFreshSources: booleanValue('ORACLE_REQUIRE_FRESH_SOURCES', true),
    accountFreshnessSeconds: positiveInteger('ORACLE_ACCOUNT_FRESHNESS_SECONDS', 900),
    allowedModes: modes,
    supportWebhookUrl: process.env.SUPPORT_WEBHOOK_URL?.trim() || null,
    supportWebhookSecret: process.env.SUPPORT_WEBHOOK_SECRET?.trim() || null,
    includeSyntheticForStaff: booleanValue('ORACLE_INCLUDE_SYNTHETIC_FOR_STAFF', false),
  })
}
