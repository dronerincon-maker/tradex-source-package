'use client'

import { UserButton } from '@clerk/nextjs'

/** Isolated so the standalone (single-file) build can alias it to a stub without bundling Clerk. */
export function ClerkUserButton() {
  return <UserButton />
}
