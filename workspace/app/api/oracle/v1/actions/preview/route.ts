import { previewSupportAction } from '@/lib/oracle/support-actions'
import { errorResponse, idempotencyKey, json, oracleContext, readJson } from '@/lib/oracle/http'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  try {
    const body = await readJson(request)
    const ctx = await oracleContext()
    return json(await previewSupportAction(ctx.sb, ctx.userId, body, idempotencyKey(request)), 201)
  } catch (error) {
    return errorResponse(error)
  }
}
