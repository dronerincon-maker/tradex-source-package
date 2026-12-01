
'use client'
import { ButtonLink } from '@/components/ui/button'
import { AssistantLink } from '@/components/ui/assistant-link'
export default function OracleConversation() {
  return <div className="oracle-conversation"><p className="eyebrow">PROP ORACLE · AI ASSISTANT</p><h3>Question everything.</h3><p>Firm policies. Setup details. Backtest assumptions. Ask before you commit.</p><div className="fit-start-actions"><AssistantLink surface="prop-oracle">Talk to Prop Oracle</AssistantLink><ButtonLink href="/app?view=prop-oracle">Open the Oracle workspace</ButtonLink></div><p>Answers linked to dated public sources. No live account access or order execution.</p></div>
}
