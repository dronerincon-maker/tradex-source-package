# TradeX workspace

The TradeXLabs member operating system, spun off from the `webapp` operator workspace and the "TradeX Operator Workspace" artifact: journal, playbooks, risk simulator, psychology check-in, **Prop Oracle** (evidence-bound RAG), accounts and snapshots, firm-rule library, the Academy corpus, and the Strategy lab (Evidence bench + Backtest bench). Sign-in with Clerk, storage on Supabase, voice through the TradeX ElevenLabs agent.

```
corepack pnpm install
corepack pnpm dev          # http://127.0.0.1:3002/app
corepack pnpm test         # oracle unit tests (vitest)
corepack pnpm typecheck && corepack pnpm build
```

Without keys the app runs in **preview mode**: no sign-in, localStorage state, scripted Prop Oracle, public voice agent. `docs/ORACLE-SETUP.md` walks through turning each provider on.

## Layout

- `app/app` — the workspace route and its CSS (tokens from the Evidence bench, Poppins / Montserrat / Geist Mono).
- `components/member` — workspace shell; `components/member/oracle` — Oracle panel, voice dock, accounts, rules, sources, learn.
- `lib/oracle` — the Prop Oracle service: policy gate, hybrid retrieval, deterministic calculators, Claude structured answers, validator, atomic persistence, support actions, ingestion.
- `app/api/oracle/v1/*` — query, feedback, actions, me, accounts, snapshots, rules, health. `app/api/oracle/admin/*` — staff sources and ingest.
- `supabase/migrations` — the Prop Oracle vault schema adapted for Clerk identity (`0000_clerk_identity.sql`).
- `scripts/oracle` — migrate, build-corpus, seed-dev, ingest CLI. `scripts/voice/register-tools.ts` — registers the agent client tools via the ElevenLabs API.
- `corpus/` — generated first-party corpus (offer ladder, evidence packages, Academy, workspace guide, synthetic fixture).
- `scripts/build-standalone.mjs` — single-file HTML export of the workspace (the artifact build).

## Discipline that ships with the code

Every figure inside `/app` is labelled Backtested or Sample with method and limitation. Percent-profitable is never shown as a rate. Drawdown is never summed across systems. Prop Oracle never places or recommends a trade, never promises profit, funding, a challenge pass or a payout, never performs authoritative arithmetic, and abstains when the evidence is missing, stale or conflicting.

## QuantMuse research workspace, 2026-09-30

Open **Strategy Lab > QuantMuse (DEMO)** or `/app?view=quantmuse`.
The research dashboard is served from `public/quantmuse` inside the existing app.
It does not depend on port 8501. The embedded and full-page versions share
browser-local TradeX research state, separate from the trading journal.

Canonical source: `/Users/chase/Projects/QuantMuse/ui`.
Sync and scope: `/Users/chase/Projects/QuantMuse/integrations/README.md`.
