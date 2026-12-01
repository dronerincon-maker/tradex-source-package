import { afterEach, describe, expect, test, vi } from 'vitest'
import { databaseConfig, migrationBody, migrationHash } from '../scripts/oracle/database'
import { loadOracleConfig } from '@/lib/oracle/config'

const rpc = vi.hoisted(() => vi.fn())
vi.mock('@/lib/oracle/db', () => ({ rpc }))
import { resolveTenant } from '@/lib/oracle/membership'

const viewer = { userId: 'user_test', email: null, name: null, token: 'signed-session' }
const sb = {} as Parameters<typeof resolveTenant>[0]
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks() })

describe('activation safety', () => {
  test('a signed-in user is not automatically enrolled', async () => {
    rpc.mockResolvedValueOnce('actor-id').mockResolvedValueOnce([])
    await expect(resolveTenant(sb, viewer, null)).rejects.toMatchObject({ code: 'NO_TENANT_MEMBERSHIP', status: 403 })
    expect(rpc).toHaveBeenCalledTimes(2)
  })
  test('a user cannot select another tenant', async () => {
    rpc.mockResolvedValueOnce('actor-id').mockResolvedValueOnce([{ tenant_id: 'tenant-a', role: 'member' }])
    await expect(resolveTenant(sb, viewer, 'tenant-b')).rejects.toMatchObject({ code: 'UNAUTHORIZED_TENANT' })
  })
  test('existing active membership resolves without privileged credentials', async () => {
    rpc.mockResolvedValueOnce('actor-id').mockResolvedValueOnce([{ tenant_id: 'tenant-a', role: 'member' }])
    expect((await resolveTenant(sb, viewer, 'tenant-a')).membership.tenant_id).toBe('tenant-a')
  })
  test.each(['ORACLE_REQUIRE_FRESH_SOURCES', 'ORACLE_INCLUDE_SYNTHETIC_FOR_STAFF'])('production rejects unsafe %s', (name) => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv(name, name === 'ORACLE_REQUIRE_FRESH_SOURCES' ? 'false' : 'true')
    expect(() => loadOracleConfig()).toThrow('Production requires fresh sources')
  })
  test('hosted migration connections verify TLS despite URL sslmode', () => {
    const config = databaseConfig({ DATABASE_URL: 'postgres://operator:password@db.example.com/postgres?sslmode=no-verify' })
    expect(config.ssl).toEqual({ rejectUnauthorized: true })
    expect(config.connectionString).not.toContain('sslmode')
    expect(() => databaseConfig({ DATABASE_URL: 'postgres://operator:password@db.example.com/postgres', DATABASE_SSL: 'false' })).toThrow('TLS cannot be disabled')
  })
  test('migration transaction and ledger can be committed together', () => {
    expect(migrationBody('-- baseline\nbegin;\nselect 1;\ncommit;')).toContain('select 1;')
    expect(migrationBody('begin;\nselect 1;\ncommit;')).not.toMatch(/begin;|commit;/)
    expect(() => migrationBody('begin;\nbegin;\nselect 1;\ncommit;')).toThrow('nested')
    expect(migrationHash('select 1')).not.toBe(migrationHash('select 2'))
  })
  test('public health cannot claim verified readiness from an evidence flag', async () => {
    vi.stubEnv('ORACLE_EVIDENCE_STATUS', 'approved')
    const { GET } = await import('@/app/api/oracle/v1/health/route')
    const body = await (await GET()).json()
    expect(body.ready_for_customer_traffic).toBe(false)
    expect(body.dependencies.evidence_library).toBe('unverified')
  })
})
