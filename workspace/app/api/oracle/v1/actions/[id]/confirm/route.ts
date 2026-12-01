import { confirmSupportAction } from '@/lib/oracle/support-actions'
import { errorResponse, idempotencyKey, json, oracleContext, readJson } from '@/lib/oracle/http'

export const runtime = 'nodejs'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await readJson(request)
    const ctx = await oracleContext()
    return json(await confirmSupportAction(ctx.config, ctx.sb, ctx.userId, id, body, idempotencyKey(request)))
  } catch (error) {
    return errorResponse(error)
  }
}
