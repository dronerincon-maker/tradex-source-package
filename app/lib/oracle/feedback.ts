import { randomUUID } from 'node:crypto'
import type { AppClient } from '@/lib/supabase/server'
import { many, one, rpc } from './db'
import { OracleError } from './errors'
import { validateFeedbackRequest } from './validation'

export async function submitFeedback(sb: AppClient, userId: string, rawBody: unknown): Promise<{ trace_id: string; feedback_id: string; escalated: boolean }> {
  const traceId = randomUUID()
  const request = validateFeedbackRequest(rawBody)
  const answer = await one<{ id: string; tenant_id: string }>(sb.from('oracle_answers').select('id,tenant_id,user_id').eq('id', request.answerId).limit(1))
  if (!answer) throw new OracleError(404, 'ANSWER_NOT_FOUND', 'Answer was not found or is not authorized')
  const escalated = ['incorrect', 'outdated', 'unsafe'].includes(request.rating)
  const rows = await many<{ id: string }>(sb.from('feedback').insert({ tenant_id: answer.tenant_id, answer_id: request.answerId, user_id: userId, rating: request.rating, comment: request.comment, escalated }).select('id'))
  if (rows.length !== 1) throw new OracleError(503, 'FEEDBACK_PERSISTENCE_FAILED', 'Feedback was not stored')
  await rpc(sb, 'append_user_audit_event', { p_trace_id: traceId, p_tenant_id: answer.tenant_id, p_event_type: 'oracle_feedback_submitted', p_subject_type: 'feedback', p_subject_id: rows[0].id, p_request_sha256: null, p_event_data: { answer_id: request.answerId, rating: request.rating, escalated } })
  return { trace_id: traceId, feedback_id: rows[0].id, escalated }
}
