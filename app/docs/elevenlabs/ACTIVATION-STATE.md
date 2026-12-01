# Alex agent — activation state (updated 2026-09-15)

Agent: `agent_8901m20na1ykedva5sgy7jsvekvn` — "TradeXLabs | Alex | Founder Fit Specialist"
Branch: `agtbrch_2401m20na1ymet190qf8ytp3zege` (Main). Published.

## What was wrong on 15 Sep

1. **An unnamed, empty procedure was hijacking the conversation.** The dashboard's Procedure
   Hub held "Untitled Procedure" (`agtprc_3501m21ex4rtfwsrevmzvq20e54a`) with no name, no
   content and no trigger. A procedure with no trigger derives its trigger from its content, and
   with no content it matches everything: on the visitor's first real answer ("a couple accounts
   with a couple prop firms I want to automate") the agent spent its turn starting that empty
   procedure (`{"procedure_index":"1"}`) instead of responding. It must not exist. The sync
   script deletes every procedure on the branch and recreates the named set below.
2. **The prompt qualified but did not convert.** It walked eight questions and then told the
   visitor to find a button. The strongest buying signal on this offer (two or more accounts, or
   accounts at more than one firm) was not even named as a signal.
3. **The site cannot mint sessions.** Vercel project `tradexlabs-founder-pro` still has only
   `ELEVENLABS_AGENT_ID`; `ELEVENLABS_API_KEY` is absent (`vercel env ls`, 15 Sep). Every real
   conversation so far has been in the dashboard tester. Until the key is added the page shows
   the written assessment only.

## What changed (all in this repo; nothing is live until synced)

- `lib/fit-agent.ts` — rewritten prompt and opener. Short base prompt; the playbooks moved into
  procedures so they load only when triggered. Closes by calling a new client tool.
- `app/fit-assessment.tsx` — new client tool `advance_to_review`. When all eight topics are
  recorded it waits for Alex to finish the closing line, ends the session and opens the review
  screen (name, email, "Open application email"). If topics are missing it tells the agent which.
- `docs/elevenlabs/procedures/` — five named free-form procedures with explicit triggers:
  price deflection · guarantees and affordability · prop-firm permissions · the close ·
  off-track. Manifest in `procedures.json`.
- `docs/elevenlabs/advance-to-review.json` — the second client tool (exported).
- `scripts/sync-elevenlabs-agent.mjs` — applies tools, prompt, first message and procedures
  through the API. Dry-run by default; refuses to sync a procedure with no name or trigger.

## Steps to go live

1. Create a restricted API key at elevenlabs.io/app/settings/api-keys with Agents read/write
   and Tools read/write. Keep it out of source and chat.
2. From this directory:
   ```
   node scripts/export-fit-agent.cjs
   ELEVENLABS_API_KEY=… node scripts/sync-elevenlabs-agent.mjs --apply
   ```
3. In the dashboard: confirm the Procedure Hub shows exactly the five named procedures and no
   "Untitled Procedure"; confirm both client tools are attached with "wait for response" on;
   run a test conversation through the close and check the `advance_to_review` call fires.
4. Add `ELEVENLABS_API_KEY` (Production, no `NEXT_PUBLIC_` prefix) to the Vercel project and
   redeploy. `/api/elevenlabs/session` then reports `configured:true`.
5. Test on the live site: the dashboard tester cannot resolve client tools, so the close only
   works on the page.

### Dashboard fallback (no API key)

Delete "Untitled Procedure" in the Procedure Hub. Paste `system-prompt.txt` and
`first-message.txt`. Add the client tool from `advance-to-review.json` (no parameters, wait for
response on). Create the five procedures from `procedures/procedures.json` (name and trigger)
with the matching `.md` file as content, all free-form. Publish.

## Pricing is never revealed on the call (owner rule, 15 Sep)

The agent never states, confirms or hints at a price, total, discount, payment method, seat
number or tier cost, even when the visitor quotes one. It deflects once to the page's
membership section and the team's email, then continues. `agentProductFacts` in
`lib/fit-agent.ts` is the only product context it receives and carries no figures; the priced
`voiceKnowledge` in `lib/voice-content.ts` now serves the Prop Oracle path only. The budget
topic asks about an annual commitment without a number (this also changed the written
assessment's budget question and its step note). The sync script refuses to run if any agent
text contains a dollar figure, a known total, or a discount.

The page itself still shows Founder Pro pricing, the pay-in-full discount, the 50-seat cap and
the Institutional carry, which the offer ladder of record (`~/tradexlabs-funnel/lib/offer.ts`,
26 Aug reset) declares dead. That conflict is the owner's; it no longer touches the agent.

## Still open before public traffic

- Audition the voice ("Lauren", `l4Coq6695JDX9xtLqXDE`, from the template).
- Durable rate limit on `/api/elevenlabs/session` (the in-memory throttle is per instance).
- Account limits stay as configured: 7-minute calls, 2 concurrent, 20/day.
