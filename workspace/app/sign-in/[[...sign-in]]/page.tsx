import { SignIn } from '@clerk/nextjs'
import { redirect } from 'next/navigation'
import { clerkEnabled } from '@/lib/auth/config'

export default function SignInPage() {
  if (!clerkEnabled) redirect('/app')
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#050608' }}>
      <SignIn fallbackRedirectUrl="/app" />
    </main>
  )
}
