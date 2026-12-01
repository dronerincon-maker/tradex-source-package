import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import type { ClientConfig } from 'pg'

export function databaseConfig(env: Record<string, string | undefined>): ClientConfig {
  if (!env.DATABASE_URL) throw new Error('DATABASE_URL is required for database inspection/migrations')
  const url = new URL(env.DATABASE_URL)
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  // pg connection-string SSL parameters can override explicit TLS options.
  for (const key of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert']) url.searchParams.delete(key)
  if (!local && env.DATABASE_SSL === 'false') throw new Error('TLS cannot be disabled for a hosted database')
  return {
    connectionString: url.toString(), connectionTimeoutMillis: 15000,
    ssl: local && env.DATABASE_SSL === 'false' ? false : {
      rejectUnauthorized: true,
      ...(env.DATABASE_SSL_CA_FILE ? { ca: readFileSync(env.DATABASE_SSL_CA_FILE, 'utf8') } : {}),
    },
  }
}

export const migrationHash = (sql: string) => createHash('sha256').update(sql).digest('hex')

/** Existing SQL files carry one outer transaction. The runner owns it so history commits atomically. */
export function migrationBody(sql: string): string {
  const body = sql.replace(/^begin;\s*$/im, '').replace(/^commit;\s*$/im, '')
  if (/^\s*(begin|commit|rollback)\s*;/im.test(body)) throw new Error('Unexpected nested migration transaction')
  return body
}
