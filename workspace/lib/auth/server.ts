import { auth, currentUser } from '@clerk/nextjs/server'
import { clerkEnabled } from './config'

export type Viewer = { userId: string; email: string | null; name: string | null; token: string | null }

/**
 * The signed-in Clerk user, or null in preview mode. The session token is what
 * Supabase verifies (Clerk is configured as a third-party auth provider), so
 * every database call made on behalf of the member carries it.
 */
export async function getViewer(): Promise<Viewer | null> {
  if (!clerkEnabled) return null
  const session = await auth()
  if (!session.userId) return null
  const user = await currentUser()
  const token = (await session.getToken()) ?? null
  return {
    userId: session.userId,
    email: user?.primaryEmailAddress?.emailAddress ?? null,
    name: user?.fullName || user?.firstName || user?.username || null,
    token,
  }
}
