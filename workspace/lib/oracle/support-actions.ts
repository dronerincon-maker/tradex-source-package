import { createHash, createHmac, randomUUID } from 'node:crypto'
import type { AppClient } from '@/lib/supabase/server'
import type { OracleConfig } from './config'
import { many, one } from './db'
import { OracleError } from './errors'
import { plainObject, requireString, requireUuid } from './validation'

export const ACTION_TYPES = ['open_support_case', 'request_source_review', 'request_onboarding_help', 'request_access_review'] as const
export type ActionType = (typeof ACTION_TYPES)[number]

function stable(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stable)
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value as object).sort().map((k) => [k, stable((value as Record<string, unknown>)[k])]))
  return value
}
export const canonicalJson = (value: unknown) => JSON.stringify(stable(value))
const sha256 = (value: string) => createHash('sha256').update(value, 'utf8').digest('hex')

const PREVIEW_TEXT: Record<ActionType, string> = {
  open_support_case: 'Open a support case with the selected answer and supplied summary attached.',
  request_source_review: 'Request a staff review of the cited source and answer.',
  request_onboarding_help: 'Request onboarding help from the TradeXLabs support team.',
  request_access_review: 'Request a review of product access and entitlement status.',
}

function validatePreview(raw: unknown) {
  const body = plainObject(raw, 'body')
  const actionType = requireString(body.action_type, 'action_type', 1, 80)
  if (!(ACTION_TYPES as readonly string[]).includes(actionType)) throw new OracleError(400, 'INVALID_REQUEST', 'Unsupported support action')
  const parameters = plainObject(body.parameters, 'parameters')
  if (canonicalJson(parameters).length > 12000) throw new OracleError(400, 'INVALID_REQUEST', 'Action parameters are too large')
  return { answerId: requireUuid(body.answer_id, 'answer_id'), actionType: actionType as ActionType, parameters }
}

async function existingIdempotency(sb: AppClient, userId: string, tenantId: string, endpoint: string, key: string, requestHash: string): Promise<unknown | null> {
  const row = await one<{ request_sha256: string; response_body: unknown }>(sb.from('idempotency_records').select('request_sha256,response_status,response_body,expires_at').eq('tenant_id', tenantId).eq('user_id', userId).eq('endpoint', endpoint).eq('idempotency_key', key).limit(1))
  if (!row) return null
  if (row.request_sha256 !== requestHash) throw new OracleError(409, 'IDEMPOTENCY_CONFLICT', 'The idempotency key was already used with a different request')
  return row.response_body
}

async function storeIdempotency(sb: AppClient, userId: string, tenantId: string, endpoint: string, key: string, requestHash: string, responseBody: unknown) {
  const { error } = await sb.from('idempotency_records').insert({ tenant_id: tenantId, user_id: userId, endpoint, idempotency_key: key, request_sha256: requestHash, response_status: 200, response_body: responseBody, expires_at: new Date(Date.now() + 24 * 3600 * 1000).toISOString() })
  if (error) throw new OracleError(502, 'SUPABASE_ERROR', error.message)
}

const requireKey = (key: string | null) => { if (!key || key.length > 200) throw new OracleError(400, 'IDEMPOTENCY_KEY_REQUIRED', 'A valid Idempotency-Key is required'); return key }

export async function previewSupportAction(sb: AppClient, userId: string, rawBody: unknown, idempotencyKey: string | null) {
  const key = requireKey(idempotencyKey)
  const request = validatePreview(rawBody)
  const answer = await one<{ id: string; tenant_id: string }>(sb.from('oracle_answers').select('id,tenant_id,user_id').eq('id', request.answerId).limit(1))
  if (!answer) throw new OracleError(404, 'ANSWER_NOT_FOUND', 'Answer was not found or is not authorized')
  const tenantId = answer.tenant_id
  const requestHash = sha256(canonicalJson(request))
  const previous = await existingIdempotency(sb, userId, tenantId, '/actions/preview', key, requestHash)
  if (previous) return previous
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString()
  const payloadHash = sha256(canonicalJson({ tenant_id: tenantId, requested_by: userId, answer_id: request.answerId, action_type: request.actionType, parameters: request.parameters }))
  const rows = await many<{ id: string; status: string; preview: string; expires_at: string }>(sb.from('support_actions').insert({ tenant_id: tenantId, requested_by: userId, answer_id: request.answerId, action_type: request.actionType, status: 'pending_confirmation', preview: PREVIEW_TEXT[request.actionType], parameters: request.parameters, payload_sha256: payloadHash, expires_at: expiresAt }).select('id,status,preview,expires_at'))
  if (rows.length !== 1) throw new OracleError(503, 'ACTION_PERSISTENCE_FAILED', 'Action preview was not stored')
  const response = { trace_id: randomUUID(), action_id: rows[0].id, status: rows[0].status, preview: rows[0].preview, expires_at: rows[0].expires_at }
  await storeIdempotency(sb, userId, tenantId, '/actions/preview', key, requestHash, response)
  return response
}

async function invokeSupportWebhook(config: OracleConfig, payload: Record<string, unknown>) {
  if (!config.supportWebhookUrl || !config.supportWebhookUrl.startsWith('https://') || !config.supportWebhookSecret || config.supportWebhookSecret.length < 32) {
    throw new OracleError(503, 'SUPPORT_INTEGRATION_UNAVAILABLE', 'The support action integration is not configured')
  }
  const rawBody = canonicalJson(payload)
  const timestamp = Math.floor(Date.now() / 1000).toString()
  const signature = createHmac('sha256', config.supportWebhookSecret).update(`${timestamp}.${rawBody}`, 'utf8').digest('hex')
  const response = await fetch(config.supportWebhookUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Prop-Oracle-Timestamp': timestamp, 'X-Prop-Oracle-Signature': signature, 'Idempotency-Key': String(payload.action_id) }, body: rawBody })
  const text = await response.text()
  let body: unknown
  try { body = text ? JSON.parse(text) : {} } catch { body = { raw: text.slice(0, 500) } }
  if (!response.ok) throw new OracleError(502, 'SUPPORT_INTEGRATION_ERROR', 'Support integration failed', { downstream_status: response.status })
  return body
}

export async function confirmSupportAction(config: OracleConfig, sb: AppClient, userId: string, actionId: string, rawBody: unknown, idempotencyKey: string | null) {
  requireUuid(actionId, 'action_id')
  const body = plainObject(rawBody, 'body')
  if (body.confirmation !== true) throw new OracleError(400, 'CONFIRMATION_REQUIRED', 'confirmation must be true')
  const key = requireKey(idempotencyKey)
  const action = await one<{ id: string; tenant_id: string; requested_by: string; answer_id: string | null; action_type: string; status: string; parameters: unknown; payload_sha256: string; expires_at: string; external_reference: string | null; result: unknown }>(sb.from('support_actions').select('id,tenant_id,requested_by,answer_id,action_type,status,parameters,payload_sha256,expires_at,external_reference,result').eq('id', actionId).limit(1))
  if (!action) throw new OracleError(404, 'ACTION_NOT_FOUND', 'Action was not found or is not authorized')
  if (action.requested_by !== userId) throw new OracleError(403, 'ACTION_NOT_AUTHORIZED', 'Only the requester may confirm this action')
  const requestHash = sha256(canonicalJson({ action_id: actionId, confirmation: true }))
  const endpoint = `/actions/${actionId}/confirm`
  const previous = await existingIdempotency(sb, userId, action.tenant_id, endpoint, key, requestHash)
  if (previous) return previous
  if (action.status === 'succeeded') {
    const response = { trace_id: randomUUID(), action_id: actionId, status: 'succeeded', external_reference: action.external_reference, result: action.result }
    await storeIdempotency(sb, userId, action.tenant_id, endpoint, key, requestHash, response)
    return response
  }
  if (action.status !== 'pending_confirmation') throw new OracleError(409, 'ACTION_STATE_CONFLICT', `Action is ${action.status}`)
  if (Date.parse(action.expires_at) <= Date.now()) {
    await sb.from('support_actions').update({ status: 'expired' }).eq('id', actionId)
    throw new OracleError(410, 'ACTION_EXPIRED', 'The action preview expired; request a new preview')
  }
  const expectedHash = sha256(canonicalJson({ tenant_id: action.tenant_id, requested_by: action.requested_by, answer_id: action.answer_id, action_type: action.action_type, parameters: action.parameters }))
  if (expectedHash !== action.payload_sha256) throw new OracleError(409, 'ACTION_PAYLOAD_MISMATCH', 'The stored action payload does not match its hash')

  const confirmedAt = new Date().toISOString()
  const { error: confirmError } = await sb.from('support_actions').update({ status: 'executing', confirmed_at: confirmedAt }).eq('id', actionId).eq('status', 'pending_confirmation')
  if (confirmError) throw new OracleError(502, 'SUPABASE_ERROR', confirmError.message)
  try {
    const result = await invokeSupportWebhook(config, { action_id: actionId, tenant_id: action.tenant_id, requested_by: userId, answer_id: action.answer_id, action_type: action.action_type, parameters: action.parameters, confirmed_at: confirmedAt })
    const externalReference = typeof (result as { reference?: unknown })?.reference === 'string' ? (result as { reference: string }).reference : null
    await sb.from('support_actions').update({ status: 'succeeded', executed_at: new Date().toISOString(), external_reference: externalReference, result }).eq('id', actionId)
    const response = { trace_id: randomUUID(), action_id: actionId, status: 'succeeded', external_reference: externalReference, result }
    await storeIdempotency(sb, userId, action.tenant_id, endpoint, key, requestHash, response)
    return response
  } catch (error) {
    await sb.from('support_actions').update({ status: 'failed', executed_at: new Date().toISOString(), result: { error: (error as Error).message } }).eq('id', actionId)
    throw error
  }
}
