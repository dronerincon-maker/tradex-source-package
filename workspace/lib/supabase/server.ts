import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AppClient = SupabaseClient<any, 'app', any>
import { clerkEnabled, supabaseEnabled } from '@/lib/auth/config'

/** All Prop Oracle tables live in the `app` schema (see supabase/migrations). */
export const APP_SCHEMA = 'app'

/**
 * A Supabase client that acts AS THE MEMBER. It sends the Clerk session token,
 * and Row-Level Security keys off `auth.jwt()->>'sub'` (the Clerk user id,
 * mapped to a stable uuid by app.current_actor_id()). This is the only client
 * the query path may use — never the service role.
 */
export function userSupabase(token: string): AppClient {
  if (!supabaseEnabled) throw new Error('Supabase is not configured')
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    db: { schema: APP_SCHEMA },
    auth: { persistSession: false, autoRefreshToken: false },
    accessToken: async () => token,
  })
}

/**
 * Service-role client. Server-only, used for ingestion, membership bootstrap
 * and admin operations that RLS deliberately blocks for members. It is never
 * instantiated inside the query pipeline.
 */
export function serviceSupabase(): AppClient {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseEnabled || !key) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured')
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    db: { schema: APP_SCHEMA },
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export const supabaseReady = () => supabaseEnabled && clerkEnabled
