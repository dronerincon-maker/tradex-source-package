import { Poppins, Montserrat } from 'next/font/google'

// Type system from the Evidence Bench / mid-ticket funnel tokens: Poppins headings,
// Montserrat body, Geist Mono (root layout) for anything instrumented.
const poppins = Poppins({ subsets: ['latin'], weight: ['500', '600'], variable: '--font-poppins' })
const montserrat = Montserrat({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-montserrat' })

export default function MemberLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${poppins.variable} ${montserrat.variable} tx-shell`}>{children}</div>
}
