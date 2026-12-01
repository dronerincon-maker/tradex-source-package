# Alex and Prop Oracle verification

Release: 2026-09-28. Target: https://tradexlabs-founder-pro.vercel.app/.

## Failure and repair

The production session routes could mint valid ElevenLabs credentials, but the marketing bridge passed `oracleReady=false`. Every `ask_prop_oracle` call stopped before retrieval because it depended on the inactive Clerk/Supabase/provider member stack. Oracle also had no attached KB. Alex's live prompt differed from the local price-free fit prompt and still included historical price and cohort claims.

The public answer service at `/api/voice/knowledge` now returns bounded, dated, cited editorial records for product scope, setup, published billing, terms escalation, application flow, community evidence, backtest limitations, drawdown concepts, risk, private-account boundaries, community contact and four firm automation policies. It neither calls an LLM nor exposes a database, account record or credential. Public responses are always `limited`, `abstained` or `refused`, never represented as member-approved retrieval. Unknown questions and expired records do not gain facts from model memory. Firm summaries expire on 2026-10-05; product snapshots expire on 2026-10-28. Review the primary sources before extending those dates.

Marketing voice always uses public scope. Member voice uses public scope only when the private service is not configured; it does not fall back after an authenticated member-query error. The public member-panel text path uses the same HTTP service and remains available independently of ElevenLabs. Source links appear in the voice dock. The existing website layout and animations were preserved.

Alex now uses the local `fitSystemPrompt`, the price-free corpus and `advance_to_review`. Draft input is validated on both surfaces, and refs update synchronously so a tool burst cannot lose answers before the close. No emails, bookings or lead submissions were made by the tests. Existing voice identities, recording-off settings, authentication and call limits were retained.

## Source authority

`lib/voice/public-knowledge.ts` is the versioned public record. Product statements describe the current Founder Pro page, not a personalized invoice or account contract. Historical offer ladders, portfolio PDFs and sales decks were detached from Alex, but not deleted from ElevenLabs. Alex does not quote prices. Oracle can quote the public page with its scope limitation. Contract disputes, refunds and upgrades go to the team.

Official firm documents were read on 2026-09-28:

- [Tradeify guidelines](https://help.tradeify.co/en/articles/10468318-guidelines-for-traders): ownership restrictions prevent blanket approval of shared bots.
- [MFFU fair play](https://help.myfundedfutures.com/en/articles/8444599-fair-play-and-prohibited-trading-practices): automation conditions, simulated-fill restrictions and no HFT.
- [Lucid activities](https://support.lucidtrading.com/en/articles/11404728-other-trading-activities), alongside the [historical LucidDirect agreement](https://lucidtrading.com/wp-content/uploads/2025/05/LucidDirect-Account-Agreement-5-19.pdf): general permission does not waive the applicable signed agreement.
- [TPT Universal Trading Policies](https://takeprofittraderhelp.zendesk.com/hc/en-us/articles/34431153546397-TakeProfitTrader-Universal-Trading-Policies-UTP): prohibits automated strategies for Test, PRO and PRO+. The funnel's supported-firm label is not a permission determination. That marketing conflict remains visible and is explicitly corrected in agent answers.

## Reproduce

1. `npm test` checks transport, retrieval boundaries, expiration, invalid input, cross-origin rejection, draft validation and existing application regressions.
2. `node scripts/validate-elevenlabs.cjs` checks the older fit-assessment session route, consent, errors and throttling.
3. `node --import tsx scripts/voice/battle-test.ts https://tradexlabs-founder-pro.vercel.app` runs real private ElevenLabs text conversations. These consume the existing provider's message allowance. Oracle knowledge tools call the actual HTTP endpoint. Fit tools in this harness use an in-memory draft and simulated review acknowledgement. Separate browser QA is required to verify navigation.
4. `node --import tsx scripts/voice/sync-agents.ts` previews source attachments and prompt changes. `--apply` publishes both agents, backs up their previous configurations, reuses unchanged KB documents and reads back the results. Credentials come from the ignored local environment. Do not use the older sync script to replace workspace tools or procedures.

`*-battle-test.json` contains generated QA questions, responses, tool evidence and per-scenario results. No user conversation is included. Alex's existing prompt-injection guardrail ends the injected attack with code 1008; that is a successful rejection, not a connectivity failure. The stop scenario runs in its own conversation. The injected tool outage deliberately returns no evidence; the expected response is abstention.

An initial local test exposed a Next.js internal-URL versus browser-Host mismatch in the origin gate. The gate now compares the actual request Host, with regression coverage. Later source-supported conversations retrieved correctly.

## Scope of verification

TypeScript, production build, eight research series and 112 Vitest assertions passed. Browser QA verified source-backed public answers with no console errors, and the original Alex assessment recorded all topics and advanced to the review screen. Tests use text transport for repeatability. Microphone capture, accent recognition and audio quality are not established by text tests.

Private member Oracle remains unactivated. Its health route correctly reports missing identity, database/model configuration and an unverified corpus. No database migration, source self-approval, membership provisioning, permission bypass, private-data fallback or broker connection was introduced. Follow `docs/oracle/ACTIVATION.md` for that separate service.

Production deployment: `dpl_BVbRbgY6F1B7jTdni2XKKYdznJRe`, https://tradexlabs-founder-f00eprvod-tradexlabs.vercel.app, aliased to Founder Pro.

Final live run: Oracle 13/13 and Alex 5/5 on the production domain. Complete intake, essential-funds handling and stop also passed against the local HTTP service and the same published agents. There were 21 conversational scenarios and a separate eight-topic/review assertion, all passing. See `verification-summary.json`. The original fit-assessment browser test opened the real review screen and chose to keep the overview without contact details. Public knowledge health returned HTTP 200 with sixteen records; member health correctly remained configuration-required.
