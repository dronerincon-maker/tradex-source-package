import type { VoiceAgent } from './config'

/** Fail closed: never retry a private agent as a public one, including after 401/503. */
export async function requestVoiceSession(agent: VoiceAgent, fetcher: typeof fetch = fetch, transport: 'webrtc' | 'websocket' = 'webrtc') {
  const res = await fetcher('/api/voice/session', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ agent, ...(transport === 'websocket' ? { transport } : {}) }), cache: 'no-store',
  })
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401) throw new Error('Sign in to start a voice session.')
    if (body?.error?.code === 'VOICE_NOT_CONFIGURED') throw new Error('Voice is awaiting its secure server connection. Please try again once setup is complete.')
    if (body?.error?.code === 'ORACLE_VOICE_NOT_CONFIGURED') throw new Error('The new Oracle voice is not connected yet. You can still use the Prop Oracle text panel.')
    throw new Error('Voice could not connect. Please try again in a moment.')
  }
  if (transport === 'websocket') {
    if (typeof body?.signedUrl !== 'string' || !body.signedUrl.startsWith('wss://api.elevenlabs.io/')) throw new Error('Voice received an invalid session. Please try again.')
    return body.signedUrl as string
  }
  if (typeof body?.token !== 'string' || !body.token.trim()) throw new Error('Voice received an invalid session. Please try again.')
  return body.token as string
}
