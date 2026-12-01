import { submitFeedback } from '@/lib/oracle/feedback'
import { errorResponse, json, oracleContext, readJson } from '@/lib/oracle/http'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  try {
    const body = await readJson(request)
    const ctx = await oracleContext()
    return json(await submitFeedback(ctx.sb, ctx.userId, body), 201)
  } catch (error) {
    return errorResponse(error)
  }
}
