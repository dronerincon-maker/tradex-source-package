import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { ClerkProvider } from '@clerk/nextjs'
import { clerkEnabled } from '@/lib/auth/config'
import '@/app/workspace-globals.css'

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: 'TradeX Workspace',
  description: 'The TradeXLabs member workspace: journal, playbooks, risk, Prop Oracle, and the Strategy lab.',
  robots: { index: false, follow: false },
}

export const viewport: Viewport = { colorScheme: 'dark', themeColor: '#050608' }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const tree = (
    <html lang="en" className={`dark bg-black ${geistSans.variable} ${geistMono.variable}`}>
      <body className="font-sans text-white antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
  // ClerkProvider mounts only with real keys; a placeholder key would throw and take the app down.
  return clerkEnabled ? <ClerkProvider afterSignOutUrl="/sign-in">{tree}</ClerkProvider> : tree
}
