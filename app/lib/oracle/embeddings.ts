import { OracleError } from './errors'
import type { OracleConfig } from './config'

/**
 * Query and chunk embeddings. The schema pins vector(1536) with
 * text-embedding-3-small, so embeddings stay on OpenAI while reasoning runs on
 * Claude. Model and dimension are a versioned pair; changing either means a
 * re-ingestion and a new evaluation run.
 */
export async function createEmbeddings(config: OracleConfig, inputs: string[]): Promise<number[][]> {
  if (!Array.isArray(inputs) || inputs.length < 1) throw new OracleError(500, 'EMBEDDING_INPUT_ERROR', 'Embedding input must be a non-empty array')
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new OracleError(500, 'CONFIGURATION_ERROR', 'OPENAI_API_KEY is not configured')
  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: config.embeddingModel, input: inputs, encoding_format: 'float' }),
  })
  const text = await response.text()
  let parsed: { data?: { index: number; embedding: number[] }[]; error?: { message?: string; type?: string } }
  try { parsed = text ? JSON.parse(text) : {} } catch { parsed = {} }
  if (!response.ok) throw new OracleError(502, 'EMBEDDING_PROVIDER_ERROR', parsed?.error?.message || 'Embedding request failed', { provider_status: response.status })
  const embeddings = [...(parsed.data || [])].sort((a, b) => a.index - b.index).map((item) => item.embedding)
  if (embeddings.length !== inputs.length) throw new OracleError(502, 'EMBEDDING_RESPONSE_ERROR', 'Embedding count mismatch')
  for (const embedding of embeddings) {
    if (!Array.isArray(embedding) || embedding.length !== config.embeddingDimensions) throw new OracleError(502, 'EMBEDDING_DIMENSION_MISMATCH', `Expected ${config.embeddingDimensions} embedding dimensions`)
    if (!embedding.every(Number.isFinite)) throw new OracleError(502, 'EMBEDDING_RESPONSE_ERROR', 'Embedding contains a non-finite value')
  }
  return embeddings
}
