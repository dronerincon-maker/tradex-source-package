/**
 * Registers the workspace's client tools on the TradeX ElevenLabs agent through
 * the API, so nobody has to click through the console.
 *
 *   ELEVENLABS_API_KEY=… pnpm tsx scripts/voice/register-tools.ts            # create missing tools, attach all to the agent
 *   ELEVENLABS_API_KEY=… pnpm tsx scripts/voice/register-tools.ts --check    # read-only: what is on the agent today
 *
 * Source of truth for the tool contracts: docs/workspace-elevenlabs/client-tools.json.
 * Existing tools with the same name are reused (never duplicated); the agent's
 * other tool ids are preserved.
 */
import '../oracle/_env'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { need } from '../oracle/_env'

async function main() {

  const API = 'https://api.elevenlabs.io'
  const key = need('ELEVENLABS_API_KEY')
  const agentId = process.env.ELEVENLABS_AGENT_ID?.trim() || process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID?.trim() || 'agent_8901m20na1ykedva5sgy7jsvekvn'
  const check = process.argv.includes('--check')

  type Contract = { name: string; description: string; expects_response: boolean; parameters: Record<string, unknown> }
  const contracts = JSON.parse(readFileSync(resolve(process.cwd(), 'docs/workspace-elevenlabs/client-tools.json'), 'utf8')) as Contract[]

  async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(`${API}${path}`, { ...init, headers: { 'xi-api-key': key, 'Content-Type': 'application/json', ...(init.headers || {}) } })
    const text = await res.text()
    if (!res.ok) throw new Error(`${init.method || 'GET'} ${path} → ${res.status}: ${text.slice(0, 400)}`)
    return (text ? JSON.parse(text) : {}) as T
  }

  type Prompt = { prompt?: string; tool_ids?: string[]; tools?: { name: string; type?: string }[]; [k: string]: unknown }
type Agent = { agent_id: string; name: string; conversation_config: { agent?: { prompt?: Prompt } } }
  type ToolRow = { id: string; tool_config: { type: string; name: string; description?: string; expects_response?: boolean; parameters?: unknown } }

  const agent = await api<Agent>(`/v1/convai/agents/${agentId}`)
  // Full backup of the agent before any write; never committed (.backups is git-ignored).
  mkdirSync(resolve(process.cwd(), '.backups'), { recursive: true })
  const backup = resolve(process.cwd(), `.backups/agent-${agentId}-${Date.now()}.json`)
  writeFileSync(backup, JSON.stringify(agent, null, 2))
  const prompt = agent.conversation_config.agent?.prompt || {}
  const currentIds = prompt.tool_ids || []
  const inline = (prompt.tools || []).map((t) => t.name)
  console.log(`agent: ${agent.name} (${agent.agent_id})`)
  console.log(`tool_ids on agent: ${currentIds.length}${inline.length ? ` · inline legacy tools: ${inline.join(', ')}` : ''}`)

  const list = await api<{ tools: ToolRow[] }>('/v1/convai/tools')
  const byName = new Map(list.tools.map((t) => [t.tool_config.name, t]))
  const attached = list.tools.filter((t) => currentIds.includes(t.id)).map((t) => `${t.tool_config.name} (${t.tool_config.type})`)
  console.log(`attached: ${attached.join(', ') || 'none'}`)
  console.log(`workspace contracts: ${contracts.map((c) => c.name).join(', ')}`)
  if (check) process.exit(0)

  // ElevenLabs requires every schema property to carry a description (or a dynamic-variable marker).
  const describe = (schema: Record<string, unknown>): Record<string, unknown> => {
    const out = { ...schema }
    if (out.type === 'object' && out.properties && typeof out.properties === 'object') {
      out.properties = Object.fromEntries(Object.entries(out.properties as Record<string, Record<string, unknown>>).map(([k, v]) => [k, describe({ description: `The ${k.replace(/_/g, ' ')}.`, ...v })]))
    }
    if (out.type === 'array' && out.items && typeof out.items === 'object') out.items = describe({ description: 'Item.', ...(out.items as Record<string, unknown>) })
    return out
  }
  const ids = new Set(currentIds)
  for (const c of contracts) {
    const existing = byName.get(c.name)
    if (existing) {
      ids.add(existing.id)
      console.log(`reuse   ${c.name} → ${existing.id}`)
      continue
    }
    const created = await api<ToolRow>('/v1/convai/tools', { method: 'POST', body: JSON.stringify({ tool_config: { type: 'client', name: c.name, description: c.description, expects_response: c.expects_response, parameters: describe(c.parameters) } }) })
    ids.add(created.id)
    console.log(`created ${c.name} → ${created.id}`)
  }
  // The API refuses a prompt that carries both inline (legacy) tools and tool_ids. Migrate each inline
  // tool to a standalone tool (reusing one with the same name if it exists), then drop the inline list.
  for (const legacy of (prompt.tools || []).filter((t) => t.type !== 'system')) { // system tools live in built_in_tools already
    const existing = byName.get(legacy.name)
    if (existing) { ids.add(existing.id); console.log(`migrate ${legacy.name} → reuse ${existing.id}`); continue }
    const created = await api<ToolRow>('/v1/convai/tools', { method: 'POST', body: JSON.stringify({ tool_config: legacy }) })
    ids.add(created.id); console.log(`migrate ${legacy.name} → created ${created.id}`)
  }
  // Write back the WHOLE prompt object with only tool_ids changed, so a shallow merge on the server cannot drop the prompt text or other settings.
  const nextPrompt: Prompt = { ...prompt, tool_ids: [...ids] }
  delete nextPrompt.tools
  await api(`/v1/convai/agents/${agentId}`, { method: 'PATCH', body: JSON.stringify({ conversation_config: { agent: { prompt: nextPrompt } } }) })
  const after = await api<Agent>(`/v1/convai/agents/${agentId}`)
  const ap = after.conversation_config.agent?.prompt || {}
  const promptIntact = (ap.prompt || '') === (prompt.prompt || '')
  console.log(`agent now carries ${ap.tool_ids?.length ?? 0} tool ids · prompt text ${promptIntact ? 'unchanged' : 'CHANGED (restore from ' + backup + ')'} · legacy inline tools: ${(ap.tools || []).map((t) => t.name).join(', ') || 'none'}`)
  console.log(`backup: ${backup}`)

}

main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exit(1) })
