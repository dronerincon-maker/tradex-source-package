import type { AppClient } from '@/lib/supabase/server'
import { OracleError } from './errors'

/** Thin helpers over supabase-js that surface PostgREST errors as OracleErrors. */
export function fromPostgrest(error: unknown): OracleError {
  const e = error as { code?: string; message?: string; details?: string; hint?: string }
  const status = e.code === '42501' ? 403 : e.code === '28000' ? 401 : e.code === 'PGRST116' ? 404 : 502
  return new OracleError(status, 'SUPABASE_ERROR', e.message || 'Supabase request failed', { code: e.code, details: e.details, hint: e.hint })
}

export async function rpc<T = unknown>(sb: AppClient, fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await sb.rpc(fn, args)
  if (error) throw fromPostgrest(error)
  return data as T
}

export async function many<T = Record<string, unknown>>(query: PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> {
  const { data, error } = await query
  if (error) throw fromPostgrest(error)
  return (data || []) as T[]
}

export async function one<T = Record<string, unknown>>(query: PromiseLike<{ data: unknown; error: unknown }>): Promise<T | null> {
  const rows = await many<T>(query)
  return rows[0] ?? null
}
