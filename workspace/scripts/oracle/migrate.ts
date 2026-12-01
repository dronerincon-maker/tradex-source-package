/**
 * Applies supabase/migrations/*.sql in order against DATABASE_URL (the Supabase
 * direct connection string, Settings → Database). Records applied files in
 * app.schema_migrations so re-runs are idempotent.
 *
 *   pnpm oracle:migrate            # apply pending
 *   pnpm oracle:migrate --status   # list
 */
import './_env'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Client } from 'pg'
import { need } from './_env'

async function main() {

  const dir = resolve(process.cwd(), 'supabase/migrations')
  const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()
  const client = new Client({ connectionString: need('DATABASE_URL'), ssl: process.env.DATABASE_SSL === 'false' ? undefined : { rejectUnauthorized: false } })
  await client.connect()
  await client.query('create schema if not exists app')
  await client.query('create table if not exists app.schema_migrations (name text primary key, applied_at timestamptz not null default now())')
  const applied = new Set((await client.query<{ name: string }>('select name from app.schema_migrations')).rows.map((r) => r.name))
  if (process.argv.includes('--status')) {
    for (const f of files) console.log(`${applied.has(f) ? 'applied ' : 'pending '} ${f}`)
    await client.end(); process.exit(0)
  }
  for (const f of files) {
    if (applied.has(f)) continue
    const sql = readFileSync(resolve(dir, f), 'utf8')
    process.stdout.write(`applying ${f} … `)
    try {
      await client.query(sql) // each file carries its own begin/commit
      await client.query('insert into app.schema_migrations (name) values ($1)', [f])
      console.log('ok')
    } catch (error) {
      console.log('FAILED')
      console.error((error as Error).message)
      await client.query('rollback').catch(() => {})
      await client.end(); process.exit(1)
    }
  }
  await client.end()
  console.log('migrations complete')

}

main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exit(1) })
