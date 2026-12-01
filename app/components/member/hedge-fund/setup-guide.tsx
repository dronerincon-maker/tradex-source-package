'use client'

import * as React from 'react'
import { ArrowRight, Check, ExternalLink, LockKeyhole, X } from 'lucide-react'

const steps = [
  { title: 'Open the local workspace.', body: 'The research engine runs on your computer. Start your configured TradeXLabs local server, then open the research desk. The hosted app does not connect to it automatically.' },
  { title: 'Connect data and Anthropic.', body: 'In the local setup guide, save your Financial Datasets key first, then your Anthropic API key. Keys remain in the local credential store. API access and billing are separate from a Claude chat subscription.' },
  { title: 'Start with one snapshot.', body: 'Use AAPL and MSFT, select an available Anthropic model, review the exposure limits, and acknowledge provider charges. Run research, then inspect each model’s reasoning. Every order remains simulated.' },
]

export function SetupGuide({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = React.useRef<HTMLDialogElement>(null)
  React.useEffect(() => { if (open) dialog.current?.showModal(); else dialog.current?.close() }, [open])
  return <dialog ref={dialog} className="hf-guide" aria-labelledby="hf-setup-title" onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className="hf-guide-shell">
      <aside className="hf-guide-rail">
        <span className="hf-kicker">LOCAL RESEARCH SETUP</span>
        <h2>Your providers.<br/>Your research desk.</h2>
        <p>The interface is available here. Research execution and credentials stay in your local workspace.</p>
        <ol>{['Open your workspace', 'Connect your providers', 'Review your first study'].map((label, i) => <li key={label}><span className="hf-hosted-step"><span>{i + 1}</span>{label}</span></li>)}</ol>
        <div className="hf-local-note"><LockKeyhole size={17}/><p>This hosted preview has no API-key fields and does not store or sync local research results.</p></div>
      </aside>
      <section className="hf-guide-body">
        <button className="hf-close" onClick={onClose} aria-label="Close setup guide"><X size={20}/></button>
        <span className="hf-kicker">THREE STEPS TO YOUR FIRST STUDY</span>
        <h2 id="hf-setup-title">Take the next step locally.</h2>
        <div className="hf-hosted-steps">{steps.map((step, i) => <article key={step.title}><span className="hf-kicker">0{i + 1}</span><h3>{step.title}</h3><p>{step.body}</p></article>)}</div>
        <a className="hf-btn primary" href="http://127.0.0.1:3001/app?view=ai-hedge-fund" target="_blank" rel="noreferrer">Open local research desk <ArrowRight size={15}/></a>
        <p className="hf-hint">Requires the configured local server on this computer, at port 3001.</p>
        <div className="hf-guide-tip"><strong><Check size={14}/> New to AI Hedge Fund?</strong><p>Install the engine and follow its setup instructions before connecting it to your local TradeXLabs workspace.</p><a className="hf-text-link" href="https://github.com/virattt/ai-hedge-fund#quickstart" target="_blank" rel="noreferrer">Read the engine setup guide <ExternalLink size={14}/></a></div>
      </section>
    </div>
  </dialog>
}
