import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextResponse, type NextRequest } from 'next/server'

/**
 * Member routes are protected only once real Clerk keys exist. Without them the
 * middleware is a passthrough and the workspace runs in local preview mode.
 */
const isProtected = createRouteMatcher(['/app(.*)', '/api/oracle(.*)', '/api/workspace(.*)'])
const clerkOn =
  typeof process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY === 'string' &&
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.startsWith('pk_')

export default clerkOn
  ? clerkMiddleware(async (auth, req) => {
      if (isProtected(req) && req.nextUrl.pathname !== '/api/oracle/v1/health') await auth.protect()
    })
  : function passthrough(_req: NextRequest) {
      return NextResponse.next()
    }

export const config = {
  matcher: ['/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|webmanifest|mp4|txt|xml|json)).*)', '/(api|trpc)(.*)'],
}
