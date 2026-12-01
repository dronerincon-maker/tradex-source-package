import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { OracleAnswerSchema, type OracleAnswer } from './answer-schema'
import { SYSTEM_PROMPT } from './prompt'
import { OracleError } from './errors'
import type { OracleConfig } from './config'

let client: Anthropic | null = null
const anthropic = () => (client ??= new Anthropic())

/**
 * One structured-output call. The system prompt is frozen and cached; the
 * volatile evidence envelope rides in the user turn. Adaptive thinking is on
 * because the answer must reconcile several evidence rows against a strict
 * contract, and the validator will reject any drift anyway.
 */
export async function createStructuredAnswer(config: OracleConfig, { userPrompt, correction = null }: { userPrompt: string; correction?: string | null }): Promise<{ output: OracleAnswer; requestId: string | null }> {
  let response
  try {
    response = await anthropic().messages.parse({
      model: config.reasoningModel,
      max_tokens: 8000,
      thinking: { type: 'adaptive' },
      system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: correction ? `${userPrompt}\n\nVALIDATION CORRECTION:\n${correction}` : userPrompt }],
      output_config: { format: zodOutputFormat(OracleAnswerSchema) },
    })
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) throw new OracleError(429, 'MODEL_RATE_LIMITED', 'The reasoning model is rate limited; retry shortly')
    if (error instanceof Anthropic.APIConnectionError) throw new OracleError(502, 'MODEL_PROVIDER_ERROR', 'Could not reach the reasoning model')
    if (error instanceof Anthropic.APIError) throw new OracleError(502, 'MODEL_PROVIDER_ERROR', error.message, { provider_status: error.status })
    throw error
  }
  if (response.stop_reason === 'refusal') throw new OracleError(422, 'MODEL_REFUSAL', 'The reasoning model declined the request')
  const output = response.parsed_output
  if (!output) throw new OracleError(502, 'MODEL_RESPONSE_ERROR', 'Structured model output could not be parsed')
  return { output, requestId: response.id || null }
}
