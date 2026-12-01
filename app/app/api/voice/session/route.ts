import { json, errorResponse, readJson } from '@/lib/oracle/http'
import { OracleError } from '@/lib/oracle/errors'
import { VOICE_AGENT_ID } from '@/lib/voice/config'
import { getViewer } from '@/lib/auth/server'
import { clerkEnabled } from '@/lib/auth/config'

export const runtime = 'nodejs'

/** Only known agent roles can mint private tokens; credentials never reach the browser. */
export async function POST(request: Request) {
  try {
    const origin = request.headers.get('origin')
    if (origin && new URL(origin).host !== (request.headers.get('host') || new URL(request.url).host)) throw new OracleError(403, 'INVALID_ORIGIN', 'Start voice from this site.')
    if (clerkEnabled && !await getViewer()) throw new OracleError(401, 'UNAUTHENTICATED', 'Sign in to start a voice session')
    const body = await readJson(request, 1024) as { agent?: unknown; transport?: unknown }
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new OracleError(400, 'INVALID_AGENT', 'Choose Alex or Oracle.')
    const role = body.agent ?? 'alex'
    if (role !== 'alex' && role !== 'oracle') throw new OracleError(400, 'INVALID_AGENT', 'Choose Alex or Oracle.')
    const transport = body.transport ?? 'webrtc'
    if (transport !== 'webrtc' && transport !== 'websocket') throw new OracleError(400, 'INVALID_TRANSPORT', 'Choose a supported connection.')
    const apiKey = process.env.ELEVENLABS_API_KEY?.trim()
    if (!apiKey) throw new OracleError(503, 'VOICE_NOT_CONFIGURED', 'The secure voice connection is not configured.')
    const agentId = role === 'oracle' ? process.env.ELEVENLABS_ORACLE_AGENT_ID?.trim() : process.env.ELEVENLABS_ALEX_AGENT_ID?.trim() || process.env.ELEVENLABS_AGENT_ID?.trim() || VOICE_AGENT_ID
    if (!agentId) throw new OracleError(503, 'ORACLE_VOICE_NOT_CONFIGURED', 'The Oracle agent is not configured.')
    const endpoint = transport === 'websocket' ? 'get-signed-url' : 'token'
    const res = await fetch(`https://api.elevenlabs.io/v1/convai/conversation/${endpoint}?agent_id=${encodeURIComponent(agentId)}`, { headers: { 'xi-api-key': apiKey }, cache: 'no-store', signal: AbortSignal.timeout(15000) })
    if (!res.ok) throw new OracleError(503, 'VOICE_SESSION_UNAVAILABLE', `ElevenLabs token request failed (${res.status})`)
    const data = await res.json()
    if (transport === 'websocket') {
      if (typeof data.signed_url !== 'string' || !data.signed_url.startsWith('wss://api.elevenlabs.io/')) throw new OracleError(502, 'INVALID_VOICE_TOKEN', 'ElevenLabs returned an invalid session.')
      return json({ signedUrl: data.signed_url, agent: role, agent_id: agentId })
    }
    const { token } = data
    if (typeof token !== 'string' || !token.trim()) throw new OracleError(502, 'INVALID_VOICE_TOKEN', 'ElevenLabs returned an invalid session.')
    return json({ token, agent: role, agent_id: agentId })
  } catch (error) { return errorResponse(error) }
}
