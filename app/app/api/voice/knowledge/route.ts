import { answerPublicQuestion, KNOWLEDGE_VERSION, PUBLIC_FACTS } from '@/lib/voice/public-knowledge'
import type { OracleMode } from '@/lib/oracle/config'

export const runtime = 'nodejs'
const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers })
export function GET() { return json({ available: true, scope: 'public_sources', version: KNOWLEDGE_VERSION, sourceCount: PUBLIC_FACTS.length, privateAccounts: false }) }
export async function POST(request: Request) {
  const origin = request.headers.get('origin')
  try { if (origin && new URL(origin).host !== (request.headers.get('host') || new URL(request.url).host)) return json({ error: { code: 'INVALID_ORIGIN', message: 'Ask from this site.' } }, 403) }
  catch { return json({ error: { code: 'INVALID_ORIGIN', message: 'Ask from this site.' } }, 403) }
  let body: unknown
  try {
    const reader = request.body?.getReader()
    if (!reader) return json({ error: { code: 'INVALID_BODY', message: 'Enter a question.' } }, 400)
    let size = 0; const chunks: Uint8Array[] = []
    try { while (true) { const { value, done } = await reader.read(); if (done) break; size += value.byteLength; if (size > 8192) { await reader.cancel(); return json({ error: { code: 'TOO_LARGE', message: 'Keep the question under 2,000 characters.' } }, 413) }; chunks.push(value) } } finally { reader.releaseLock() }
    const bytes = new Uint8Array(size); let offset = 0; for (const c of chunks) { bytes.set(c, offset); offset += c.length }
    body = JSON.parse(new TextDecoder().decode(bytes))
  } catch { return json({ error: { code: 'INVALID_BODY', message: 'Enter a valid question.' } }, 400) }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: { code: 'INVALID_BODY', message: 'Enter a question.' } }, 400)
  const { question, mode = 'CSM' } = body as Record<string, unknown>
  if (typeof question !== 'string' || question.trim().length < 3 || question.length > 2000 || !['CSM', 'RULES', 'EDUCATION'].includes(String(mode))) return json({ error: { code: 'INVALID_QUESTION', message: 'Use 3 to 2,000 characters and a supported mode.' } }, 400)
  return json(answerPublicQuestion(question.trim(), mode as OracleMode))
}
