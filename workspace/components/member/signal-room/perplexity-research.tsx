'use client'

import { useState } from 'react'
import { financePrompt, researchReceipt } from '@/lib/signal-room/perplexity'
import { download } from '@/lib/signal-room/model'

export function PerplexityResearch({ symbol }: { symbol: string }) {
  const [notes, setNotes] = useState('')
  const [threadUrl, setThreadUrl] = useState('')
  const [sourceTime, setSourceTime] = useState('')
  const [retrievedAt, setRetrievedAt] = useState('')
  const [receiptSymbol, setReceiptSymbol] = useState('')
  const [prompt, setPrompt] = useState('')
  const [message, setMessage] = useState('')

  async function prepare() {
    const next = financePrompt(symbol, new Date().toISOString())
    setPrompt(next)
    try { await navigator.clipboard.writeText(next); setMessage('Research prompt copied. Paste it into Perplexity Search.') }
    catch { setMessage('Select and copy the prompt below.') }
  }

  function exportNotes() {
    try {
      const receipt = researchReceipt({ symbol: receiptSymbol || symbol, retrievedAt, sourceTime, threadUrl, notes })
      download('tradex-perplexity-research.md', receipt)
      setMessage('Research receipt exported. Save it with your decision brief.')
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Export could not finish.') }
  }

  return <details className="sr-panel" style={{ padding: 20, marginBottom: 16 }}>
    <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Perplexity Finance research</summary>
    <p className="sr-muted">Research catalysts and sources for {symbol}. Open Finance with your own Perplexity account. Use Search for quick briefs; Computer uses account credits.</p>
    <div className="sr-row" style={{ flexWrap: 'wrap', margin: '12px 0' }}>
      <a className="sr-btn" href="https://www.perplexity.ai/finance" target="_blank" rel="noopener noreferrer">Open Finance ↗</a>
      <button type="button" className="sr-btn" onClick={prepare}>Copy research prompt</button>
    </div>
    {prompt && <label className="sr-field"><span>Prompt to review</span><textarea rows={5} readOnly value={prompt}/></label>}
    <label className="sr-field"><span>Perplexity research page URL</span><input type="url" value={threadUrl} onChange={event => setThreadUrl(event.target.value)} placeholder="https://www.perplexity.ai/search/..."/></label>
    <label className="sr-field"><span>Source data time and timezone</span><input value={sourceTime} onChange={event => setSourceTime(event.target.value)} placeholder="As shown by the source, or unknown"/></label>
    <label className="sr-field"><span>Findings and primary source links</span><textarea rows={5} value={notes} onChange={event => { setNotes(event.target.value); setRetrievedAt(new Date().toISOString()); if (!receiptSymbol) setReceiptSymbol(symbol) }} placeholder="Paste facts, source URLs, conflicting evidence, and what remains unknown."/></label>
    <p className="sr-muted">Receipt instrument: {receiptSymbol || symbol}. Notes remain in this open page until exported. Chart data stays separate. Sources still need your review.</p>
    <button type="button" className="sr-btn" onClick={exportNotes}>Export research receipt</button>
    <button type="button" className="sr-btn quiet" onClick={() => { setNotes(''); setThreadUrl(''); setSourceTime(''); setRetrievedAt(''); setReceiptSymbol(''); setPrompt(''); setMessage('New receipt ready for the current instrument.') }}>Start new receipt</button>
    {message && <p role="status">{message}</p>}
  </details>
}
