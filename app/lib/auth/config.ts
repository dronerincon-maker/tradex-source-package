/**
 * Auth and database feature flags. Everything degrades to a local preview:
 * without REAL Clerk keys the workspace runs unauthenticated with localStorage
 * state, and Prop Oracle shows its configuration state instead of answering.
 *
 * GOTCHA (carried from tradex-os): never set a placeholder publishable key that
 * starts with `pk_` — any `pk_` value flips Clerk on, and an invalid key throws
 * and takes the whole app down. Leave it unset until you have a real key.
 */
export const clerkEnabled =
  typeof process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY === 'string' &&
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.startsWith('pk_')

export const supabasePublicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()

export const supabaseEnabled =
  !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!supabasePublicKey

export const memberConfigured = clerkEnabled && !!process.env.CLERK_SECRET_KEY && supabaseEnabled

/** Prop Oracle needs auth (tenant identity), the database, and both model providers. */
export const oracleConfigured =
  memberConfigured && !!process.env.ANTHROPIC_API_KEY && !!process.env.OPENAI_API_KEY

export type PlatformStatus = {
  clerk: boolean
  supabase: boolean
  reasoningModel: boolean
  embeddingModel: boolean
  oracle: boolean
  evidenceStatus: string
}

export function platformStatus(): PlatformStatus {
  return {
    clerk: clerkEnabled,
    supabase: supabaseEnabled,
    reasoningModel: !!process.env.ANTHROPIC_API_KEY,
    embeddingModel: !!process.env.OPENAI_API_KEY,
    oracle: oracleConfigured,
    evidenceStatus: process.env.ORACLE_EVIDENCE_STATUS?.trim() || 'not_loaded',
  }
}
