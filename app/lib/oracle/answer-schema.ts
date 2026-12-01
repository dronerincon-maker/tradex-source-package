import { z } from 'zod'

/** The Prop Oracle answer contract (07_PROMPTS_AND_CONTRACTS/answer-contract.schema.json), as zod. */
export const AnswerStatus = z.enum(['supported', 'limited', 'abstained', 'refused'])
export const NextActionType = z.enum(['view_source', 'contact_support', 'open_support_case', 'continue_onboarding'])

export const ClaimSchema = z.object({
  text: z.string().min(1).max(1200),
  citation_ids: z.array(z.string().min(1).max(200)).min(1).max(5),
})

export const NextActionSchema = z.object({
  type: NextActionType,
  label: z.string().min(1).max(160),
  requires_confirmation: z.boolean(),
})

export const OracleAnswerSchema = z.object({
  status: AnswerStatus,
  direct_answer: z.string().min(1).max(5000),
  claims: z.array(ClaimSchema).max(20),
  calculation_references: z.array(z.number().int().min(0)).max(20),
  limitations: z.array(z.string().min(1).max(600)).max(12),
  next_actions: z.array(NextActionSchema).max(6),
  escalation: z.object({ recommended: z.boolean(), reason: z.string().min(1).max(600).nullable() }),
})

export type OracleAnswer = z.infer<typeof OracleAnswerSchema>
export type Claim = z.infer<typeof ClaimSchema>
export type NextAction = z.infer<typeof NextActionSchema>

const isObject = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v)

/** Shape checks that go beyond the schema (status/claims consistency). */
export function validateAnswerShape(answer: unknown): string[] {
  const errors: string[] = []
  if (!isObject(answer)) return ['Answer is not an object']
  const parsed = OracleAnswerSchema.safeParse(answer)
  if (!parsed.success) errors.push(...parsed.error.issues.map((i) => `${i.path.join('.') || 'answer'}: ${i.message}`))
  const status = answer.status
  const claims = Array.isArray(answer.claims) ? answer.claims : []
  if ((status === 'supported' || status === 'limited') && claims.length < 1) errors.push('Supported or limited answers require at least one cited claim')
  if ((status === 'abstained' || status === 'refused') && claims.length > 0) errors.push('Abstained or refused answers must not assert factual claims')
  return errors
}
