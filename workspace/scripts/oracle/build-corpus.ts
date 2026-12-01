/**
 * Builds the first-party Prop Oracle corpus into corpus/*.md from sources that
 * already exist in this repo or its siblings. Nothing here is invented:
 *  - product: the 26 Aug 2026 offer ladder (lib/offer.ts in tradexlabs-funnel, mirrored below)
 *  - evidence: the NinjaTrader/TradeStation exports in public/data/evidence-runs.json
 *  - education: the Academy modules (tradex-os/lib/academy/data.json), HTML stripped
 *  - onboarding: the workspace guide (written for this app)
 * Firm rules are NOT generated: no approved capture with a source URL and hash exists on disk.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..', '..')
const out = resolve(root, 'corpus')
mkdirSync(out, { recursive: true })

// ---------- product (offer ladder, 26 Aug 2026 reset) ----------
const LADDER = [
  { id: 'orb', name: 'ORB', price: '$99 per month', cadence: 'monthly', execution: 'Your own webhook (PineConnector or TradersPost) if you want automation', includes: ['6 ORB scripts for TradingView', 'Works on the free TradingView plan', 'Prop-firm SOPs for the firms we support', 'Member community and direct support'], excludes: ['No NinjaTrader strategies', 'No member app. Access is through Whop'] },
  { id: 'pivots', name: 'PIVOTS', price: '$199 per month', cadence: 'monthly', execution: 'Your own webhook if you want automation', includes: ['Everything in ORB', '2 PIVOTS scripts for TradingView', 'Live sessions and workshops'], excludes: ['No NinjaTrader strategies', 'No member app. Access is through Whop'] },
  { id: 'orb-automated', name: 'ORB Automated', price: '$239 per month', cadence: 'monthly', execution: 'NinjaTrader on your own machine or your own VPS. TradeX Labs does not host it', includes: ['Everything in PIVOTS', '2 ORB strategies for NinjaTrader with native execution, no bridge', 'Member app: journal, account tracking, SOP lookup'], excludes: ['No PIVOTS strategies for NinjaTrader'] },
  { id: 'full-automation', name: 'Full Automation', price: '$299 per month', cadence: 'monthly', execution: 'NinjaTrader on your own machine or your own VPS. You own the box; TradeX Labs sets it up with you', includes: ['Everything in ORB Automated', '2 PIVOTS strategies for NinjaTrader'], excludes: ['Member app is the standard build: journal, account tracking, SOP lookup'] },
  { id: 'pro', name: 'TradeX Pro', price: '$399 per month, billed annually', cadence: 'annual', execution: 'A server you contract in your own name. TradeX Labs sets it up with you and keeps it running; you hold the keys', includes: ['Everything in Full Automation', 'The full strategy library, including releases while you are a member', 'Member app, full build: prop simulator, performance hub, multi-account view', 'Managed server, set up with you'], excludes: ['Annual only. There is no month-to-month plan at this tier.'], disclosure: 'Billed once a year. You will be charged $4,788 today, then annually until you cancel.' },
]
let product = `# TradeX Labs offer ladder\n\nSource: lib/offer.ts (offer of record, reset 26 August 2026). All checkout runs through Whop. Prices are what the customer is charged, in the cadence they are charged it.\n\n`
for (const r of LADDER) {
  product += `## ${r.name}\n\nPrice: ${r.price}. Billing cadence: ${r.cadence}.\n\nWhere automation runs: ${r.execution}.\n\nIncludes:\n${r.includes.map((i) => `- ${i}`).join('\n')}\n\nDoes not include:\n${r.excludes.map((i) => `- ${i}`).join('\n')}\n\n${r.disclosure ? `Billing disclosure: ${r.disclosure}\n\n` : ''}`
}
product += `## Institutional\n\nInstitutional is off the ladder. It is application, qualification and cohort based and is not sold through checkout.\n\n## What is not promised\n\nNo rung promises profit, a funded account, a payout, or any trading result. Trading futures and leveraged products involves substantial risk of loss and is not suitable for every person. Backtested and hypothetical performance has inherent limitations and does not represent actual trading.\n`
writeFileSync(resolve(out, 'product-offer-ladder.md'), product)

// ---------- evidence (from the exports) ----------
type Run = { name: string; platform: string; instrument: string; bar: string; label: string; folder: string; files: string[]; verify: { comm: { net: number; maxdd: number; wins: number; losses: number; even: number; pf: number; n: number }; nocomm: { net: number; maxdd: number; wins: number; losses: number; even: number; pf: number; n: number } }; trades: number[][] }
const data = JSON.parse(readFileSync(resolve(root, 'public/data/evidence-runs.json'), 'utf8')) as { runs: Record<string, Run> }
const money = (v: number) => `${v < 0 ? '-' : ''}$${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const fdate = (m: number) => new Date(m * 60000).toISOString().slice(0, 10)
let evidence = `# Backtest evidence packages\n\nEvidence type: backtested result. Method: platform strategy backtest exports (NinjaTrader 8 or TradeStation), trade by trade, recomputed from the trade list before publication. Limitation: hypothetical performance has inherent limitations and does not represent actual trading; it does not predict future results.\n\n`
for (const [key, r] of Object.entries(data.runs)) {
  const first = fdate(r.trades[0][0]), last = fdate(r.trades[r.trades.length - 1][1])
  const c = r.verify.comm, g = r.verify.nocomm
  const ts = r.platform === 'TradeStation'
  evidence += `## ${r.name} on ${r.platform}\n\nRun key: ${key}. Instrument: ${r.instrument}. Bars: ${r.bar}. Strategy label in export: ${r.label}. Period: ${first} to ${last}. Closed trades: ${c.n}.\n\n`
  evidence += `Net of modelled costs: net profit ${money(c.net)}, profit factor ${c.pf}, max drawdown ${money(-c.maxdd)} (closed-trade peak to trough), ${c.wins} winning trades, ${c.losses} losing trades, ${c.even} even trades.\n\n`
  evidence += `Gross of costs (comparison only, not a result): net profit ${money(g.net)}, profit factor ${g.pf}, max drawdown ${money(-g.maxdd)}.\n\n`
  evidence += ts
    ? `Cost model: the TradeStation "Commissions" workbook models slippage only; its commission field is zero, so both views are gross of commission. Sizing is a fixed 10 contracts, so dollar figures are not comparable with the NinjaTrader run of the same system.\n\n`
    : `Cost model: commission per the NinjaTrader Brokerage Monthly template; slippage is not modelled. Position size varies per trade under a risk-per-trade rule.\n\n`
  if (key === 'nt_orb') evidence += `Known trap: the settings file lists a 1 January 2013 start date, but the first trade is ${first}. Commission drag on this run is large: gross ${money(g.net)} becomes ${money(c.net)} net.\n\n`
  evidence += `The platform's "percent profitable" row is exported but is not published as a rate; profit factor and drawdown are the honest summary. Source files: ${r.files.join(', ')} in folder "${r.folder}".\n\n`
}
evidence += `## Suite context\n\nThe five NinjaTrader runs net of costs (QuantORB 4.1, Quant Pivots II, Session Run, Quant Pivots I, QuantORB 3.1) are the funnel's verified set: 8,223 closed trades and $291,256.10 net. Drawdown is never summed across systems. TradeStation and NinjaTrader figures are never presented side by side as comparable.\n`
writeFileSync(resolve(out, 'evidence-backtests.md'), evidence)

// ---------- education (Academy modules) ----------
const academyPath = ['/Users/chase/tradex-os/lib/academy/data.json', resolve(root, 'corpus/_academy.json')].find((p) => existsSync(p))
if (academyPath) {
  const academy = JSON.parse(readFileSync(academyPath, 'utf8')) as { modules: { id: string; group: string; kicker: string; title: string; subtitle: string; content: string[] }[] }
  const strip = (html: string) => html.replace(/<h3[^>]*>/g, '\n### ').replace(/<\/h3>/g, '\n').replace(/<li[^>]*>/g, '- ').replace(/<\/li>/g, '\n').replace(/<\/p>/g, '\n\n').replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&rsquo;|&#8217;/g, '’').replace(/&ldquo;|&rdquo;/g, '"').replace(/\n{3,}/g, '\n\n').trim()
  const groups = new Map<string, string>()
  for (const m of academy.modules) {
    const body = `## ${m.title}\n\n${m.subtitle}\n\n${m.content.map(strip).join('\n\n')}\n\n`
    groups.set(m.group, (groups.get(m.group) || '') + body)
  }
  for (const [group, body] of groups) {
    writeFileSync(resolve(out, `education-academy-${group}.md`), `# TradeX Academy · ${group}\n\nEducational material from the member Academy. General explanations only; not personalized advice. Historical evidence is not a prediction of future results.\n\n${body}`)
  }
}

// ---------- onboarding (this workspace) ----------
writeFileSync(resolve(out, 'onboarding-workspace-guide.md'), `# TradeX workspace guide

## What the workspace is

The TradeX workspace is the member operating system: a trade journal, playbooks, a risk simulator, a psychology check-in, Prop Oracle, and the Strategy lab. It runs at /app. Sign in with your TradeX Labs account.

## Trade journal

Log closed trades with the instrument, direction, setup, net P&L after commissions and slippage, execution notes, and whether you followed your plan. The journal is the record Prop Oracle can reference when you ask about your own process. Export a CSV backup from the Trade journal page at any time.

## Playbooks

Three educational operating procedures: opening range breakout, liquidity sweep, and post-session review. Mark a playbook as reviewed after reading it. Playbooks are illustrative process only; no backtested or live performance is claimed for them.

## Risk simulator

A hypothetical static drawdown model: starting balance, maximum loss allowance, risk per trade, and consecutive full-stop losses. It excludes trailing drawdown, daily resets, unrealized P&L, commissions and extra slippage. It does not verify a firm's rules or account eligibility.

## Psychology check-in

Record how you are arriving, set one process goal, and complete the session checklist. Preparation resets each local calendar day.

## Prop Oracle

Prop Oracle answers from approved, versioned sources with a citation on every factual claim. It has three modes: Product and setup (CSM), Firm rules (RULES), and Concepts (EDUCATION). It abstains when a source is missing, stale, or conflicting. It never places or recommends a trade, never guarantees profit, funding, a challenge pass, or a payout, and never performs authoritative arithmetic itself; threshold comparisons come from deterministic calculators shown in the answer. Voice mode uses the TradeX concierge agent; the microphone turns on only after you press start.

## Accounts

Add an account reference and manual snapshots (balance, equity, daily P&L, trailing drawdown level, open positions). Snapshots are customer-entered evidence for your own use; Prop Oracle uses a snapshot for a threshold check only while it is within the freshness window.

## Strategy lab

Evidence bench: the real NinjaTrader 8 and TradeStation exports, recomputed from the trade list before display. Backtest bench: a backtrader engine model on ORCL sample data, labelled SAMPLE; it is not a TradeX system.

## Support

Use the support action in a Prop Oracle answer to open a support case, request a source review, request onboarding help, or request an access review. Every action is previewed and requires your explicit confirmation before anything is sent.
`)
console.log('corpus written to', out)

// ---------- learn.json for the workspace Learn view ----------
if (academyPath) {
  const academy = JSON.parse(readFileSync(academyPath, 'utf8')) as { modules: { id: string; group: string; kicker: string; title: string; subtitle: string; content: string[] }[] }
  const strip = (html: string) => html.replace(/<h3[^>]*>/g, '\n### ').replace(/<\/h3>/g, '\n').replace(/<li[^>]*>/g, '- ').replace(/<\/li>/g, '\n').replace(/<\/p>/g, '\n\n').replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&rsquo;|&#8217;/g, '’').replace(/&ldquo;|&rdquo;/g, '"').replace(/\n{3,}/g, '\n\n').trim()
  const titles: Record<string, string> = { playbook: 'Prop firm playbook', firm: 'Firm paths', algo: 'Algorithms', risk: 'Risk', roadmap: 'Roadmap' }
  const groups = [...new Set(academy.modules.map((m) => m.group))].map((key) => ({ key, title: titles[key] || key, modules: academy.modules.filter((m) => m.group === key).map((m) => ({ id: m.id, kicker: m.kicker, title: m.title, subtitle: m.subtitle, body: m.content.map(strip).join('\n\n') })) }))
  mkdirSync(resolve(root, 'public/data'), { recursive: true })
  writeFileSync(resolve(root, 'public/data/learn.json'), JSON.stringify({ groups }))
  console.log('learn.json written')
}
