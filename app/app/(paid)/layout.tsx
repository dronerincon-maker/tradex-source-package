import type { Metadata } from 'next';
import './paid.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://tradexlabs-founder-pro.vercel.app')),
  title: 'Founder Pro | The human variable | TradeXLabs',
  description: 'Every trade has a human variable. Explore Founder Pro: ORB + PIVOTS and setup support. You remain responsible for monitoring and risk.',
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Every trade has a human variable.',
    description: 'Founder Pro. ORB + PIVOTS. Setup support. Start with a fit assessment.',
    images: [{ url: '/campaigns/human-variable/01-human-variable.png', width: 1122, height: 1402, alt: 'The human variable. Founder Pro campaign artwork.' }],
  },
};

export default function PaidLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
