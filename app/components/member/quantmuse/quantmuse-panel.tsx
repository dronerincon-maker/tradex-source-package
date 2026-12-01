import { ExternalLink } from 'lucide-react'

/** Same-origin, generated-data research. No broker or member account is shared. */
export function QuantMusePanel() {
  const source = '/quantmuse/index.html?workspace=tradex'
  return (
    <section aria-label="QuantMuse research workspace" style={{ minWidth: 0 }}>
      <div className="tx-note" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 16 }}>
        <span><strong>DEMO</strong> · Generated prices and strategy simulations. Saved in this browser, separate from your trading journal.</span>
        <a className="tx-button" href={source} target="_blank" rel="noreferrer">
          Open full workspace <ExternalLink size={14} aria-hidden="true" />
        </a>
      </div>
      <iframe
        title="QuantMuse research dashboard"
        src={`${source}&embedded=1`}
        style={{ display: 'block', width: '100%', height: 'max(820px, calc(100dvh - 240px))', border: '1px solid var(--line)', borderRadius: 12, background: '#f6f7fb' }}
      />
    </section>
  )
}
