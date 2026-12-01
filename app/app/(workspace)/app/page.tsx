import type { Metadata } from 'next'
import { WorkspaceThemeProvider } from '@/components/member/workspace-theme'
import { MemberApp } from '@/components/member/member-app'
import { platformStatus } from '@/lib/auth/config'
import { getViewer } from '@/lib/auth/server'
import { voiceServerEnabled } from '@/lib/voice/config'
import './member.css'
import './theme.css'
import './bench.css'
import './oracle.css'
import './light.css'
import './hedge-fund.css'
import '@/packages/quant-workbench/styles.css'

export const metadata: Metadata = {
  title: 'TradeX Workspace',
  description: 'Your trading plan, risk controls, journal, Prop Oracle and execution review in one workspace.',
}

export const dynamic = 'force-dynamic'

export default async function MemberPage() {
  const platform = platformStatus()
  const viewer = await getViewer()
  return (
    <WorkspaceThemeProvider>
      <MemberApp platform={platform} viewer={viewer ? { name: viewer.name, email: viewer.email } : null} voiceServer={voiceServerEnabled()} />
    </WorkspaceThemeProvider>
  )
}
