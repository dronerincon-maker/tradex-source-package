# TradeXLabs fit specialist: activation handoff

The code, supplied OGL orb, product context, opening, and eight-question qualification flow are implemented. **The ElevenLabs account agent has not been created or connected.** The signed-in Agents page rendered blank, and no ElevenLabs credentials were configured in this project. The site labels voice setup as in progress and offers the functional written assessment.

## The conversation

Alex is a warm, natural-sounding AI fit specialist with occasional dry wit. The framing is mutual suitability: visitors explain their process, rather than receive a sales pitch. Alex identifies itself as AI, asks one question per turn, listens to interruptions, and does not approve applications.

Eight topics: experience, firm/platform, accounts, process bottleneck, operating discipline, risk ownership, timing, and the annual commitment. Lack of affordability or a desire for guaranteed payouts is not treated as an objection to overcome. Final suitability decisions belong to the team.

The prompt includes the current four-algorithm ORB/PIVOTS offer, managed Windows infrastructure, exact annual prices and eligible discounted methods, 50 total founder seats, Institutional license terms, supported-firm limitations, Prop Oracle boundaries, and no order path or outcome promises. No remaining-seat count is invented. Contact details are collected only on the local review screen.

## Setup using the API

1. Create a restricted ElevenLabs API key with permission to create an agent and client tool. Store it in your local environment, not in source or chat. The account's API/Agents plan must permit these operations.
2. Optionally set `ELEVENLABS_VOICE_ID` to a licensed voice from the account. The script defaults to the standard voice ID used in ElevenLabs' official client-tool example. Audition it before activation; its perceived warmth and wit cannot be validated by code.
3. From the project root, run `node scripts/export-fit-agent.cjs`, then `node scripts/create-elevenlabs-agent.mjs`. The latter makes account changes. It creates one private agent and a client-only draft tool, preserving the returned IDs in `provisioned-agent.json` so retries do not duplicate resources. After an uncertain network timeout, inspect the account before rerunning.
4. The script configures 7-minute calls, two concurrent sessions and a conservative daily limit of 20, with audio recording disabled and transcript retention set to seven days. Confirm these account settings were accepted. It uses the provider's default language model and `eleven_turbo_v2_5` voice generation; the earlier requested local GGUF is not used by this agent.
5. Add `ELEVENLABS_AGENT_ID` and a session-scoped `ELEVENLABS_API_KEY` to Vercel Environment Variables for this project. Do not use a `NEXT_PUBLIC_` prefix. Redeploy. The setup-status endpoint then reports configuration availability, not provider health.
6. In agent overrides, allow the conversation `text_only` override for the optional text chat. Keep system-prompt and voice overrides disabled. The same client draft tool is used in both modes.
7. Before opening public traffic, test the cases below. Keep account usage limits in place and add a durable Vercel/WAF rate limit on `/api/elevenlabs/session`; the route's in-memory throttle is local to an instance and is not a global spend cap.

## Setup using the dashboard

Create a new blank agent named **TradeXLabs | Alex | Founder Fit Specialist**. Paste `system-prompt.txt` into its system prompt and `first-message.txt` into its first message. The product knowledge is already included in the prompt; `product-knowledge.txt` is a separate reference copy. Add the client tool from `record-fit-answer.json` with the same name and parameters. Require a tool response. Use private signed-URL authentication, not an unrestricted public agent. Do not combine signed-URL authentication with a hostname allowlist. Set the duration, retention and usage limits above, then add the two server environment variables and redeploy.

## Acceptance checks before live activation

- The first message identifies Alex as AI and asks a single question.
- Interrupting speech stops the current response naturally.
- Each answer updates the correct local field through `record_fit_answer`.
- Missing/skipped answers are not fabricated; contact details are not requested aloud.
- A request for guaranteed payouts is corrected without pressure.
- Pricing is $4,788 billed annually, or $4,069.80 with the eligible method restriction.
- No financial advice, trading orders, claimed approval, live seat availability, or sent email is produced.
- The complete assessment enables **Review my assessment**, then an editable local contact/review flow. Only the visitor can choose to send the email draft.
- End, page hide, navigation away and session timeout release the microphone.
- Text mode never requests microphone access. Network and permission failures offer a written fallback.

## Implementation and references

`app/fit-assessment.tsx` uses the official React SDK and its provider. The orb reads existing input/output volume and never opens another microphone stream. `app/api/elevenlabs/session/route.ts` mints a signed WebSocket URL only after explicit chat start, validates same-origin requests and consent, and keeps the key on the server. The local draft tool validates topic keys, length and email exclusion. No automatic lead delivery, booking or order execution is connected.

[React SDK](https://elevenlabs.io/docs/eleven-agents/libraries/react), [private agent authentication](https://elevenlabs.io/docs/eleven-agents/customization/authentication), [create agent](https://elevenlabs.io/docs/eleven-agents/api-reference/agents/create), [create client tool](https://elevenlabs.io/docs/eleven-agents/api-reference/tools/create), [official configuration example](https://github.com/elevenlabs/elevenlabs-mcp/blob/main/elevenlabs_mcp/convai.py).
