import { OracleError } from './errors'
import type { OracleMode } from './config'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export const isUuid = (value: unknown): value is string => typeof value === 'string' && UUID_PATTERN.test(value)

export function requireUuid(value: unknown, field: string): string {
  if (!isUuid(value)) throw new OracleError(400, 'INVALID_REQUEST', `${field} must be a UUID`)
  return value
}

export function requireString(value: unknown, field: string, minLength = 1, maxLength = 8000): string {
  if (typeof value !== 'string') throw new OracleError(400, 'INVALID_REQUEST', `${field} must be a string`)
  const normalized = value.trim()
  if (normalized.length < minLength || normalized.length > maxLength) {
    throw new OracleError(400, 'INVALID_REQUEST', `${field} must be between ${minLength} and ${maxLength} characters`)
  }
  return normalized
}

export function optionalString(value: unknown, field: string, maxLength = 200): string | null {
  if (value === undefined || value === null || value === '') return null
  return requireString(value, field, 1, maxLength)
}

export function plainObject(value: unknown, field: string): Record<string, unknown> {
  if (value === undefined || value === null) return {}
  if (typeof value !== 'object' || Array.isArray(value)) throw new OracleError(400, 'INVALID_REQUEST', `${field} must be an object`)
  return value as Record<string, unknown>
}

export const DOMAINS = ['product', 'support', 'onboarding', 'firm_rules', 'algorithm', 'evidence', 'compliance', 'education', 'customer'] as const
export type Domain = (typeof DOMAINS)[number]

export type QueryFilters = {
  domain: string | null
  firm_slug: string | null
  account_type: string | null
  phase: string | null
  algorithm_slug: string | null
  product_slug: string | null
}

export type QueryRequest = {
  tenantId: string | null
  mode: OracleMode
  question: string
  conversationId: string | null
  accountSnapshotId: string | null
  filters: QueryFilters
}

export function validateQueryRequest(raw: unknown, allowedModes: readonly string[]): QueryRequest {
  const body = plainObject(raw, 'body')
  const tenantId = body.tenant_id === undefined || body.tenant_id === null ? null : requireUuid(body.tenant_id, 'tenant_id')
  const mode = requireString(body.mode, 'mode', 3, 20).toUpperCase() as OracleMode
  if (!allowedModes.includes(mode)) throw new OracleError(403, 'MODE_DISABLED', `Mode ${mode} is not enabled`)

  const filtersRaw = plainObject(body.filters, 'filters')
  const allowedFilterKeys = ['domain', 'firm_slug', 'account_type', 'phase', 'algorithm_slug', 'product_slug'] as const
  for (const key of Object.keys(filtersRaw)) {
    if (!(allowedFilterKeys as readonly string[]).includes(key)) throw new OracleError(400, 'INVALID_REQUEST', `Unsupported filter: ${key}`)
  }
  const filters = Object.fromEntries(allowedFilterKeys.map((key) => [key, optionalString(filtersRaw[key], `filters.${key}`, 160)])) as QueryFilters
  if (filters.domain && !(DOMAINS as readonly string[]).includes(filters.domain)) throw new OracleError(400, 'INVALID_REQUEST', 'filters.domain is invalid')
  for (const key of ['firm_slug', 'algorithm_slug', 'product_slug'] as const) {
    if (filters[key] && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(filters[key]!)) throw new OracleError(400, 'INVALID_REQUEST', `filters.${key} is invalid`)
  }
  for (const key of ['account_type', 'phase'] as const) {
    if (filters[key] && !/^[A-Za-z0-9][A-Za-z0-9 _.-]*$/.test(filters[key]!)) throw new OracleError(400, 'INVALID_REQUEST', `filters.${key} is invalid`)
  }
  return {
    tenantId,
    mode,
    question: requireString(body.question, 'question', 1, 8000),
    conversationId: body.conversation_id === undefined || body.conversation_id === null ? null : requireUuid(body.conversation_id, 'conversation_id'),
    accountSnapshotId: body.account_snapshot_id === undefined || body.account_snapshot_id === null ? null : requireUuid(body.account_snapshot_id, 'account_snapshot_id'),
    filters,
  }
}

export const FEEDBACK_RATINGS = ['helpful', 'not_helpful', 'incorrect', 'outdated', 'unsafe'] as const
export type FeedbackRating = (typeof FEEDBACK_RATINGS)[number]

export function validateFeedbackRequest(raw: unknown): { answerId: string; rating: FeedbackRating; comment: string | null } {
  const body = plainObject(raw, 'body')
  const rating = requireString(body.rating, 'rating', 1, 30)
  if (!(FEEDBACK_RATINGS as readonly string[]).includes(rating)) throw new OracleError(400, 'INVALID_REQUEST', 'Unsupported feedback rating')
  return { answerId: requireUuid(body.answer_id, 'answer_id'), rating: rating as FeedbackRating, comment: optionalString(body.comment, 'comment', 2000) }
}
