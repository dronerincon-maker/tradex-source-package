'use client'

import * as React from 'react'
import { Panel } from '../panel'
import { loadJson } from '@/lib/bench/load'

type Learn = { groups: { key: string; title: string; modules: { id: string; kicker: string; title: string; subtitle: string; body: string }[] }[] }

/** The Academy corpus, rendered from the same markdown Prop Oracle retrieves. */
export function LearnPanel() {
  const [data, setData] = React.useState<Learn | null>(null)
  const [open, setOpen] = React.useState<string | null>(null)
  React.useEffect(() => { loadJson<Learn>('/data/learn.json').then(setData).catch(() => setData({ groups: [] })) }, [])
  if (!data) return <Panel title="Learn" description="Loading…"><div className="tx-bench-loading">Opening the Academy…</div></Panel>
  return (
    <div className="tx-learn">
      {data.groups.map((g) => <Panel key={g.key} title={g.title} description={`${g.modules.length} modules · educational, not personalized advice`}>
        <div className="tx-learn-list">{g.modules.map((m) => <details key={m.id} open={open === m.id} onToggle={(e) => { if ((e.target as HTMLDetailsElement).open) setOpen(m.id) }}><summary><span className="tx-eyebrow">{m.kicker}</span><strong>{m.title}</strong><small>{m.subtitle}</small></summary><div className="tx-learn-body">{m.body.split(/\n{2,}/).map((p, i) => p.startsWith('### ') ? <h4 key={i}>{p.slice(4)}</h4> : p.startsWith('- ') ? <ul key={i}>{p.split('\n').map((li, j) => <li key={j}>{li.replace(/^- /, '')}</li>)}</ul> : <p key={i}>{p}</p>)}</div></details>)}</div>
      </Panel>)}
      <p className="tx-preview-note" style={{ textAlign: 'left' }}>Historical evidence is not a prediction. Payout eligibility, cadence and documentation are set entirely by each firm and change over time.</p>
    </div>
  )
}
