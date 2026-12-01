/** Dry run by default. --apply publishes the two known agents, preserving voice/privacy/limits.
 * Replaces their historical KB attachments without deleting any source documents.
 * Usage: node --import tsx scripts/voice/sync-agents.ts --apply
 */
import '../oracle/_env'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fitSystemPrompt, fitFirstMessage, advanceToReviewTool } from '../../lib/fit-agent'
import { PUBLIC_FACTS, KNOWLEDGE_VERSION } from '../../lib/voice/public-knowledge'

const apply = process.argv.includes('--apply')
const key = process.env.ELEVENLABS_API_KEY?.trim()
const api = async (path: string, method = 'GET', body?: unknown) => {
  if (!key) throw new Error('ELEVENLABS_API_KEY is missing')
  const r = await fetch('https://api.elevenlabs.io/v1/convai/' + path, { method, headers: { 'xi-api-key': key, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(30000) })
  if (!r.ok) throw new Error(`${method} ${path.split('?')[0]}: HTTP ${r.status}`)
  return r.json()
}
const oraclePrompt = readFileSync('docs/workspace-elevenlabs/oracle-system-prompt.txt', 'utf8')
const protocol = `TradeXLabs public knowledge, ${KNOWLEDGE_VERSION}. Public facts only. These captures do not activate private member retrieval. Source dates are capture dates, not policy effective dates. Always use ask_prop_oracle for a factual answer so the site enforces expiration and displays citations. A missing, expired or conflicting source means abstention. Product logos never approve automation. Do not infer a payout from account P&L, a future outcome from a backtest, or a trade instruction from education. Do not collect credentials or invent bookings.\n\n`
const kb = (role: string) => protocol + PUBLIC_FACTS.filter(f => role === 'oracle' || !['billing', 'terms'].includes(f.id)).map(f => `${f.title}\nSource: ${f.url}\nLocator: ${f.locator}\nCaptured: ${f.captured}; review by: ${f.reviewBy}\n${f.text}\nLimitations: ${f.limitation || 'Public source only; no private account verification.'}`).join('\n\n') + (role === 'alex' ? '\n\nAlex does not quote pricing, discounts, seat counts, payment methods or tier costs. Refer to the membership section and team for current terms.' : '')

async function main() {
  mkdirSync('docs/voice-qa', { recursive: true })
  mkdirSync('.backups', { recursive: true })
  const statePath = 'docs/voice-qa/agent-release.json'
  const state = existsSync(statePath) ? JSON.parse(readFileSync(statePath, 'utf8')) : {}
  const tools = await api('tools')
  let advance = tools.tools.find((t: any) => t.tool_config.name === 'advance_to_review')?.id
  for (const role of ['alex', 'oracle']) {
    const id = process.env[role === 'alex' ? 'ELEVENLABS_AGENT_ID' : 'ELEVENLABS_ORACLE_AGENT_ID']?.trim()
    if (!id) throw new Error(`${role}: agent ID missing`)
    const before = await api(`agents/${id}`)
    const p = before.conversation_config.agent.prompt
    const text = kb(role)
    const prompt = role === 'alex' ? fitSystemPrompt : oraclePrompt
    if (role === 'alex' && /\$\s?\d|\b(?:399|4,?788|4,?069)\b/.test(prompt + text)) throw new Error('Alex corpus contains pricing')
    if (/—/.test(prompt + text)) throw new Error('Agent copy contains an em dash')
    const hash = createHash('sha256').update(text).digest('hex')
    console.log(JSON.stringify({ role, agent: id, sources: PUBLIC_FACTS.length, oldKnowledge: p.knowledge_base.map((x: any) => x.name), promptChars: prompt.length, apply }))
    if (!apply) continue
    writeFileSync(`.backups/${role}-${Date.now()}.json`, JSON.stringify(before, null, 2), { mode: 0o600 })
    const name = `TradeXLabs ${role} public knowledge ${KNOWLEDGE_VERSION}`
    const document = state[role]?.hash === hash ? state[role].document : await api('knowledge-base/text', 'POST', { name, text })
    if (role === 'alex' && !advance) advance = (await api('tools', 'POST', advanceToReviewTool)).id
    const nextPrompt = { ...p, prompt, temperature: 0.2, knowledge_base: [{ type: 'text', id: document.id, name, usage_mode: 'auto' }], tool_ids: [...new Set([...(p.tool_ids || []), ...(role === 'alex' ? [advance] : [])])], built_in_tools: { ...p.built_in_tools, end_call: { type: 'system', name: 'end_call', description: 'End the conversation when the visitor asks to stop, or after the assessment review is open.', params: { system_tool_type: 'end_call' } } } }
    delete nextPrompt.tools
    await api(`agents/${id}`, 'PATCH', { conversation_config: { agent: { first_message: role === 'alex' ? fitFirstMessage : before.conversation_config.agent.first_message, prompt: nextPrompt } } })
    const after = await api(`agents/${id}`)
    if (after.conversation_config.agent.prompt.prompt !== prompt || after.conversation_config.agent.prompt.knowledge_base[0]?.id !== document.id) throw new Error(`${role}: readback mismatch`)
    state[role] = { agent: id, document: { id: document.id, name }, hash, promptHash: createHash('sha256').update(prompt).digest('hex'), synced: new Date().toISOString() }
    writeFileSync(statePath, JSON.stringify(state, null, 2))
    console.log(`${role}: published and read back; voice, privacy and limits retained`)
  }
}
main().catch(e => { console.error(e.message); process.exitCode = 1 })
