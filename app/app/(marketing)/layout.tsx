import MarketingAssistant from '@/app/marketing-assistant';
import { oracleConfigured } from '@/lib/auth/config';
import '@/app/marketing-assistant.css';
import '@/app/magic-text.css';
import '@/app/footer-dna.css';
import '@/app/layered-text.css';
import 'lenis/dist/lenis.css';
import '@/app/capabilities.css';
import type { Metadata } from 'next';
import '@/app/tailwind.css';
import '@/app/globals.css';
import '@/app/direct-vsl.css';
import '@/app/themes.css';
import '@/app/experience.css';
import '@/app/gradient-copy.css';
import '@/app/mobile-terminal.css';
import '@/app/testimonials-columns.css';
import '@/app/voice-console.css';
import '@/app/code-block.css';
import '@/app/workspace-dashboard.css';
import '@/app/cinematic-footer.css';
import '@/app/explainer-video.css';
import '@/app/research-workspace.css';
import '@/app/horizontal-scroll.css';
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3100')),
  title: 'TradeXLabs | Apply for Automation Access',
  description: 'Limited Spots. Apply for Automation Access. ORB and PIVOTS on a managed Windows execution server. Founder Pro: $399/mo billed yearly.',
  robots: { index: false, follow: false },
  openGraph: { title: 'TradeXLabs | Apply for Automation Access', description: 'Preloaded Windows trading servers with four institutional-grade algorithms. Automated execution. Operator control.', images: ['/assets/01-precision.jpg'] },
};
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="en" data-theme="dark" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html: `(function(){try{var q=new URLSearchParams(location.search).get('theme');var t=q||localStorage.getItem('txl-theme')||'dark';document.documentElement.dataset.theme=t==='light'?'light':'dark';}catch(e){}})();`}} /></head><body>{children}<MarketingAssistant oracleReady={oracleConfigured}/></body></html>}
