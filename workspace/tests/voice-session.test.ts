import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest'
import { requestVoiceSession } from '../lib/voice/session'
import { agentForSurface } from '../lib/voice/config'

vi.mock('@/lib/auth/server', () => ({ getViewer: vi.fn() }))
vi.mock('@/lib/auth/config', () => ({ clerkEnabled: false }))
vi.mock('@/lib/oracle/http', () => ({
  json: (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } }),
  readJson: (r: Request) => r.json(),
  errorResponse: (e: { status: number; code: string; message: string }) => Response.json({ error: { code: e.code, message: e.message } }, { status: e.status || 500 }),
}))
import { POST } from '../app/api/voice/session/route'
const req = (agent: unknown = 'alex', origin = 'https://tradex.example') => new Request('https://tradex.example/api/voice/session', { method: 'POST', headers: { origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ agent }) })
beforeEach(() => { vi.stubEnv('ELEVENLABS_API_KEY', 'test-secret'); vi.stubEnv('ELEVENLABS_ALEX_AGENT_ID', 'alex-private'); vi.stubEnv('ELEVENLABS_ORACLE_AGENT_ID', 'oracle-private') })
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals() })

describe('private voice sessions', () => {
  test.each(['alex', 'oracle'] as const)('mints only the selected %s agent and never exposes the key', async (agent) => {
    const fetcher = vi.fn().mockResolvedValue(Response.json({ token: 'short-lived-token' })); vi.stubGlobal('fetch', fetcher)
    const res = await POST(req(agent)); const body = await res.json()
    expect(res.status).toBe(200); expect(body.agent_id).toBe(`${agent}-private`); expect(body.token).toBe('short-lived-token')
    expect(JSON.stringify(body)).not.toContain('test-secret'); expect(res.headers.get('cache-control')).toBe('no-store')
    expect(fetcher.mock.calls[0][0]).toContain(`agent_id=${agent}-private`)
  })
  test('missing key fails closed before calling ElevenLabs', async () => {
    vi.stubEnv('ELEVENLABS_API_KEY', ''); const f = vi.fn(); vi.stubGlobal('fetch', f)
    const res = await POST(req()); expect(res.status).toBe(503); expect((await res.json()).error.code).toBe('VOICE_NOT_CONFIGURED'); expect(f).not.toHaveBeenCalled()
  })
  test('Oracle never falls back to Alex when its identity is missing', async () => {
    vi.stubEnv('ELEVENLABS_ORACLE_AGENT_ID', ''); const f = vi.fn(); vi.stubGlobal('fetch', f)
    const res = await POST(req('oracle')); expect((await res.json()).error.code).toBe('ORACLE_VOICE_NOT_CONFIGURED'); expect(f).not.toHaveBeenCalled()
  })
  test.each([['arbitrary-agent', 'https://tradex.example', 400], ['alex', 'https://untrusted.example', 403]])('rejects unapproved agent or origin', async (agent, origin, expected) => {
    const f = vi.fn(); vi.stubGlobal('fetch', f); expect((await POST(req(agent, origin))).status).toBe(expected); expect(f).not.toHaveBeenCalled()
  })
  test('rejects malformed upstream tokens', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ token: '' })))
    expect((await POST(req())).status).toBe(502)
  })
  test.each([401, 403, 404, 503])('client does not attempt a public fallback on HTTP %s', async (status) => {
    const f = vi.fn().mockResolvedValue(Response.json({ error: { code: 'VOICE_SESSION_UNAVAILABLE' } }, { status }))
    await expect(requestVoiceSession('oracle', f)).rejects.toThrow(); expect(f).toHaveBeenCalledTimes(1)
  })
  test('client sends role and validates token', async () => {
    const f = vi.fn().mockResolvedValue(Response.json({ token: 'test-token' }))
    expect(await requestVoiceSession('oracle', f)).toBe('test-token'); expect(JSON.parse(f.mock.calls[0][1].body)).toEqual({ agent: 'oracle' })
    await expect(requestVoiceSession('alex', vi.fn().mockResolvedValue(Response.json({ token: null })))).rejects.toThrow('invalid session')
  })
  test('factual surfaces route to Oracle while Alex is available elsewhere', () => {
    for (const surface of ['Prop Oracle', 'firm-rules', 'evidence-bench', 'sources', 'accounts']) expect(agentForSurface(surface)).toBe('oracle')
    for (const surface of ['overview', 'psychology', 'settings', 'trade-journal']) expect(agentForSurface(surface)).toBe('alex')
  })
})


describe('authenticated text transport', () => {
  test('mints a signed URL for the selected Oracle without returning the key', async () => {
    const signedUrl = 'wss://api.elevenlabs.io/v1/convai/conversation?token=test'
    const f = vi.fn().mockResolvedValue(Response.json({ signed_url: signedUrl })); vi.stubGlobal('fetch', f)
    const r = new Request('https://tradex.example/api/voice/session', { method: 'POST', headers: { origin: 'https://tradex.example' }, body: JSON.stringify({ agent: 'oracle', transport: 'websocket' }) })
    const res = await POST(r); const data = await res.json()
    expect(res.status).toBe(200); expect(data.signedUrl).toBe(signedUrl); expect(data.agent_id).toBe('oracle-private')
    expect(f.mock.calls[0][0]).toContain('get-signed-url?agent_id=oracle-private')
    expect(JSON.stringify(data)).not.toContain('test-secret')
  })
  test('text client rejects malformed or untrusted signed URLs', async () => {
    const valid = 'wss://api.elevenlabs.io/v1/convai/conversation?token=test'
    const f = vi.fn().mockResolvedValue(Response.json({ signedUrl: valid }))
    expect(await requestVoiceSession('oracle', f, 'websocket')).toBe(valid)
    expect(JSON.parse(f.mock.calls[0][1].body)).toEqual({ agent: 'oracle', transport: 'websocket' })
    for (const signedUrl of ['', 'https://api.elevenlabs.io/test', 'wss://untrusted.example/test']) {
      await expect(requestVoiceSession('oracle', vi.fn().mockResolvedValue(Response.json({ signedUrl })), 'websocket')).rejects.toThrow('invalid session')
    }
  })
})
