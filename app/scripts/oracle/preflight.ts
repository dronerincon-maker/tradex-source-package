/** No provider calls, writes, source approvals, or secret values. --database adds read-only SQL checks. */
import './_env'
import { readdirSync } from 'node:fs'
import { Client } from 'pg'
import { databaseConfig } from './database'

async function main() {
  const env = process.env
  const requirements = {
    member: ['NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY', 'CLERK_SECRET_KEY', 'NEXT_PUBLIC_SUPABASE_URL'],
    answers: ['ANTHROPIC_API_KEY', 'OPENAI_API_KEY', 'ORACLE_REASONING_MODEL'],
    ingestion: ['SUPABASE_SERVICE_ROLE_KEY', 'OPENAI_API_KEY'],
    migrations: ['DATABASE_URL'],
  }
  let blocked = false
  for (const [feature, names] of Object.entries(requirements)) {
    const missing = names.filter((name) => !env[name]?.trim())
    if (feature === 'member' && !(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY)) missing.push('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or legacy anon key)')
    console.log(`${feature}: ${missing.length ? `BLOCKED, missing ${missing.join(', ')}` : 'configured, verification required'}`)
    blocked ||= missing.length > 0
  }
  const unsafe = env.ORACLE_REQUIRE_FRESH_SOURCES === 'false' || env.ORACLE_INCLUDE_SYNTHETIC_FOR_STAFF === 'true' || (env.EMBEDDING_DIMENSIONS && env.EMBEDDING_DIMENSIONS !== '1536')
  console.log(`source safeguards: ${unsafe ? 'BLOCKED, unsafe configuration' : 'fresh sources required; synthetic retrieval disabled by default'}`)
  blocked ||= Boolean(unsafe)
  const files = readdirSync('supabase/migrations').filter((f) => f.endsWith('.sql')).sort()
  console.log(`local migrations: ${files.length}, ${files[0]} through ${files.at(-1)}`)
  if (process.argv.includes('--database')) {
    const db = new Client(databaseConfig(env))
    await db.connect()
    try {
      await db.query('begin read only')
      const tables = (await db.query("select tablename, rowsecurity from pg_tables where schemaname='app' order by tablename")).rows
      const missing = ['users','tenant_memberships','source_versions','source_chunks','workspace_state','oracle_answers'].filter((name) => !tables.some((t) => t.tablename === name))
      const unprotected = tables.filter((t) => !t.rowsecurity).map((t) => t.tablename)
      console.log(JSON.stringify({ database: { app_table_count: tables.length, missing_tables: missing, tables_without_rls: unprotected } }, null, 2))
      blocked ||= missing.length > 0 || unprotected.length > 0
      if (!missing.length) {
        const sources = (await db.query("select count(*)::int as approved_current_chunks from app.source_chunks c join app.source_versions v on v.id=c.source_version_id where v.status='approved' and v.approved_at is not null and v.customer_visible and not v.synthetic and (not v.critical or v.review_by > now()) and (v.review_by is null or v.review_by > now()) and (v.effective_from is null or v.effective_from <= now()) and (v.effective_to is null or v.effective_to > now())")).rows[0]
        console.log(JSON.stringify(sources))
        blocked ||= sources.approved_current_chunks === 0
      }
      await db.query('rollback')
    } finally { await db.end() }
  } else console.log('Database, Clerk issuer, member isolation and corpus remain unverified. Use --database plus the activation runbook.')
  process.exitCode = blocked ? 1 : 0
}
main().catch((error) => { console.error(error.message); process.exitCode = 1 })
