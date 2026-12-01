/** Public identities only. API credentials stay in the session route. */
export type VoiceAgent = 'alex' | 'oracle'
export const VOICE_AGENT_ID = process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID?.trim() || 'agent_8901m20na1ykedva5sgy7jsvekvn'
export const VOICE_AGENT_BRANCH_ID = process.env.NEXT_PUBLIC_ELEVENLABS_BRANCH_ID?.trim() || 'agtbrch_2401m20na1ymet190qf8ytp3zege'
export const VOICE_LABELS = { alex: 'Alex · AI setup assistant', oracle: 'Prop Oracle' } as const
export const agentForSurface = (surface: string): VoiceAgent => ['prop-oracle', 'oracle', 'firm-rules', 'rules', 'sources', 'evidence-bench', 'backtest-bench', 'learn', 'accounts'].includes(surface.toLowerCase().replaceAll(' ', '-')) ? 'oracle' : 'alex'
export const voiceServerEnabled = () => Boolean(process.env.ELEVENLABS_API_KEY?.trim())
