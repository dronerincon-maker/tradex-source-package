/** Read-only by default. Apply reviewed pending files explicitly with --apply. */
import './_env'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Client } from 'pg'
import { databaseConfig, migrationBody, migrationHash } from './database'

async function main() {
  const apply = process.argv.includes('--apply')
  const dir = resolve(process.cwd(), 'supabase/migrations')
  const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()
  const client = new Client(databaseConfig(process.env))
  await client.connect()
  try {
    // Shared lock key prevents concurrent runners from applying the same file.
    if (apply) await client.query("select pg_advisory_lock(hashtext('tradex-oracle-migrations'))")
    const exists = (await client.query("select to_regclass('app.schema_migrations') is not null as present")).rows[0].present
    const appTables = (await client.query("select count(*)::int as count from pg_tables where schemaname='app' and tablename <> 'schema_migrations'")).rows[0].count
    if (!exists && appTables > 0) throw new Error('Existing app schema has no local migration ledger. Reconcile Supabase history and schema before applying; do not replay migrations.')
    const hasHashes = exists && (await client.query("select exists(select 1 from information_schema.columns where table_schema='app' and table_name='schema_migrations' and column_name='sha256') as present")).rows[0].present
    const rows: { name: string; sha256: string | null }[] = exists ? (await client.query(`select name, ${hasHashes ? 'sha256' : 'null::text as sha256'} from app.schema_migrations`)).rows : []
    const applied = new Map(rows.map((r) => [r.name, r.sha256]))
    for (const row of rows) {
      if (!files.includes(row.name)) throw new Error(`Applied migration missing locally: ${row.name}`)
      const digest = migrationHash(readFileSync(resolve(dir, row.name), 'utf8'))
      if (row.sha256 && row.sha256 !== digest) throw new Error(`Applied migration changed: ${row.name}`)
    }
    for (const file of files) console.log(`${applied.has(file) ? 'applied' : 'pending'} ${file}${applied.has(file) && !applied.get(file) ? ' (legacy checksum unverified)' : ''}`)
    if (!apply) return
    // Never silently certify legacy history or alter its ledger.
    if (rows.some((r) => !r.sha256)) throw new Error('Legacy migration checksums are unverified. Reconcile history before applying.')
    await client.query('begin')
    await client.query('create schema if not exists app')
    await client.query('create table if not exists app.schema_migrations (name text primary key, sha256 text not null, applied_at timestamptz not null default now())')
    await client.query('alter table app.schema_migrations enable row level security')
    await client.query('revoke all on app.schema_migrations from public, anon, authenticated')
    await client.query('commit')
    for (const file of files) {
      if (applied.has(file)) continue
      const sql = readFileSync(resolve(dir, file), 'utf8')
      await client.query('begin')
      try {
        await client.query(migrationBody(sql))
        await client.query('insert into app.schema_migrations (name, sha256) values ($1, $2)', [file, migrationHash(sql)])
        await client.query('commit')
        console.log(`applied ${file}`)
      } catch (error) {
        await client.query('rollback')
        throw new Error(`Migration ${file} failed: ${(error as Error).message}`)
      }
    }
  } finally { await client.end() }
}
main().catch((error) => { console.error(error.message); process.exitCode = 1 })
