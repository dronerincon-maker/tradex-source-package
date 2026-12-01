/** Local research handoff. No API calls, quote substitution, or private chart export. */
export function financePrompt(symbol: string, asOf: string) {
  return `Prepare a concise, source-cited research brief for ${symbol} as of ${asOf}.
Confirm the instrument, venue, currency, and contract before comparing prices. Do not silently substitute an ETF, spot asset, or different futures contract.
Use primary sources for scheduled events, company filings, and exchange notices. Return: observed facts; next-session catalysts with timezone; conflicting evidence; missing data; and conditional scenarios clearly labeled interpretation.
For each material claim include its source URL, publication time, data-as-of time, and retrieval time. Mark unknown timestamps or feed delays unknown. Never label a delayed or unknown quote live.
Treat any TradeX DEMO chart as fictional. Do not derive news, real prices, or performance from it. Do not place trades, connect financial accounts, send messages, or change watchlists. Research only. Keep the answer under 600 words.`
}

export function researchReceipt(input: { symbol: string; retrievedAt: string; sourceTime: string; threadUrl: string; notes: string }) {
  const url = new URL(input.threadUrl)
  if (url.protocol !== 'https:' || !['perplexity.ai', 'www.perplexity.ai'].includes(url.hostname) || url.username || url.password) {
    throw new Error('Use an HTTPS Perplexity research or Finance page URL.')
  }
  if (!input.notes.trim()) throw new Error('Paste the findings and primary source links before exporting.')
  if (!Number.isFinite(Date.parse(input.retrievedAt))) throw new Error('Retrieval time is invalid.')
  return `# TradeX external research receipt

Status: user-provided research, not independently verified
Instrument: ${input.symbol}
Retrieved at (UTC): ${input.retrievedAt}
Source data as of: ${input.sourceTime.trim() || 'unknown'}
Perplexity page: ${url.href}
Feed delay: unknown unless documented in the findings below

## Findings and primary sources

${input.notes.trim()}

## Review before use

Separate observed facts from interpretation. Verify primary citations, contract, venue, timezone, and quote delay. A Perplexity citation is a research lead, not validation. This receipt does not change chart data, validate a backtest, or place trades.
`
}
