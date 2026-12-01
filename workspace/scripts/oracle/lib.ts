/** CLI wrappers over lib/oracle/ingest.ts that read local files with the service role. */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'
import { need } from './_env'
import { approveVersion, ensureSystemUsers, ingestVersion as ingestText, registerSource as registerText, SYSTEM_REVIEWER_ID, type RegisterArgs } from '../../lib/oracle/ingest'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AppClient = SupabaseClient<any, 'app', any>

export { approveVersion, ensureSystemUsers, SYSTEM_REVIEWER_ID }

export function service(): AppClient {
  return createClient(need('NEXT_PUBLIC_SUPABASE_URL'), need('SUPABASE_SERVICE_ROLE_KEY'), { db: { schema: 'app' }, auth: { persistSession: false, autoRefreshToken: false } })
}

export const registerSource = (sb: AppClient, a: Omit<RegisterArgs, 'content'> & { filePath: string }) => registerText(sb, { ...a, content: readFileSync(a.filePath, 'utf8') })
export const ingestVersion = (sb: AppClient, versionId: string, filePath: string) => ingestText(sb, versionId, readFileSync(filePath, 'utf8'))
