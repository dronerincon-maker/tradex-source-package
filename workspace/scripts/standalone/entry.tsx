import { createRoot } from 'react-dom/client'
import { MemberApp } from '@/components/member/member-app'
import { WorkspaceThemeProvider } from '@/components/member/workspace-theme'
import '@/app/app/member.css'
import '@/app/app/theme.css'
import '@/app/app/bench.css'
import '@/app/app/oracle.css'
import '@/app/app/light.css'

declare global { interface Window { __TX_MOUNT__?: () => void } }

// With the operator-sequence intro present, the workspace mounts when the visitor enters it;
// without an intro (plain build) it mounts immediately.
let mounted = false
window.__TX_MOUNT__ = () => {
  if (mounted) return; mounted = true
  const el = document.getElementById('root'); if (!el) return
  el.hidden = false; createRoot(el).render(<WorkspaceThemeProvider><MemberApp platform={{ clerk: false, supabase: false, reasoningModel: false, embeddingModel: false, oracle: false, evidenceStatus: 'not_loaded' }} viewer={null} voiceServer={false} /></WorkspaceThemeProvider>)
}
if (!document.getElementById('intro')) window.__TX_MOUNT__()
