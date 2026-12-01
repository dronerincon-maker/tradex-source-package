import { platformStatus } from '@/lib/auth/config'
import { json } from '@/lib/oracle/http'
import { PROMPT_VERSION, RETRIEVAL_VERSION } from '@/lib/oracle/config'

export const runtime = 'nodejs'

/** Unauthenticated readiness. Says what is wired, never what is loaded. */
export async function GET() {
  const s = platformStatus()
  const ready = s.oracle && s.evidenceStatus === 'approved'
  return json({
    status: ready ? 'ready' : 'configuration_required',
    service: 'tradex-workspace-prop-oracle',
    environment: process.env.ORACLE_ENVIRONMENT || 'development',
    ready_for_customer_traffic: ready,
    dependencies: {
      auth: s.clerk ? 'connected' : 'configuration_required',
      grounding_database: s.supabase ? 'connected' : 'configuration_required',
      reasoning_model: s.reasoningModel ? 'connected' : 'configuration_required',
      embedding_model: s.embeddingModel ? 'connected' : 'configuration_required',
      evidence_library: s.evidenceStatus,
    },
    versions: { prompt: PROMPT_VERSION, retrieval: RETRIEVAL_VERSION },
    safeguards: { authenticated_queries: true, tenant_isolation: true, citations_required: true, deterministic_calculations: true, stale_source_abstention: true, service_role_ingestion: 'server_only' },
  })
}
