# Voice: ElevenLabs agent in the workspace

Agent `agent_8901m20na1ykedva5sgy7jsvekvn` (branch `agtbrch_2401m20na1ymet190qf8ytp3zege`) is the voice of Prop Oracle and the coach on every voice surface in the workspace.

## How the client connects

- With `ELEVENLABS_API_KEY` set, `POST /api/voice/session` mints a private WebRTC conversation token. The agent can keep authentication enabled.
- Without it, the browser connects with the public agent id (`NEXT_PUBLIC_ELEVENLABS_AGENT_ID`, defaulting to the id above). The agent must allow public conversations for this path.
- The microphone turns on only after the member presses Start. Text fallback is always available.

## Client tools the agent can call

Register the eight tools with `pnpm voice:register` (needs `ELEVENLABS_API_KEY`; reads `client-tools.json`, creates missing tools, migrates any legacy inline client tools, attaches all by id, backs the agent up to `.backups/` first, and verifies the prompt text is unchanged). `--check` is read-only. Registered on 2026-09-15 alongside the pre-existing `record_fit_answer`; `language_detection` stays in `built_in_tools`. The workspace implements them in `components/member/oracle/use-oracle-voice.ts`:

| Tool | What the workspace does |
|---|---|
| `ask_prop_oracle` | Calls `POST /api/oracle/v1/query` with the member's session. Returns the cited answer, status and limitations as text for the agent to read. In preview mode (Oracle not configured) it returns a clear "not configured" string. |
| `open_workspace_view` | Navigates the sidebar. |
| `get_workspace_summary` | Returns journal count, plan adherence, risk per trade and checklist progress. No account numbers, no credentials. |
| `log_journal_note` | Appends to the session focus after explicit consent. |
| `set_checkin` | Sets mood and one process goal on the Psychology page; the member sees a toast and can edit. |
| `draft_journal_trade` | Opens the Log-a-trade form prefilled; nothing is saved until the member presses Save trade. |
| `open_playbook` / `list_playbooks` | Opens or lists the educational playbooks for a voice walkthrough. |

## Dynamic variables sent at session start

`member_name`, `workspace_mode` (demo or personal), `oracle_ready` (true/false), `surface` (overview, prop-oracle, psychology, playbooks, trade-journal, help, settings), `text_only`, `journal_trades`, `checklist_done`. The workspace also sends contextual updates as the member navigates ("Member is now viewing Playbooks") and when a surface-specific button is pressed (for example the playbook steps for a walkthrough, or the current mood and focus for a check-in).

## Where voice lives in the workspace

One session, mounted once at the workspace root, so it survives navigation. Entry points: the floating dock on every page; Overview → "Talk it through" on the coach banner; Prop Oracle → "Ask by voice"; Psychology → "Talk through your check-in"; a playbook dialog → "Walk me through this by voice"; Trade journal → "Dictate a trade"; Help & orientation → "Ask the Oracle by voice"; Settings → session test buttons. Use them in the prompt to decide whether to route factual questions through `ask_prop_oracle` (always, when `oracle_ready` is true).

## Prompt guidance for the agent

The agent must follow the same discipline as Prop Oracle: never place or recommend a trade, never promise profit, funding, a challenge pass or a payout, and never state a firm rule or a price from memory. Factual answers come from `ask_prop_oracle`; when the tool returns `abstained` or `refused`, say so. Historical evidence is not a prediction.


## 2026-09-15 integration update (supersedes connection details above)
Alex remains the setter. Oracle uses a separate private agent and original voice recorded in oracle-identity.json. No unauthenticated fallback exists. Both roles use server-issued conversation tokens; Type instead starts a real text-only SDK session. The shared dock is present on the marketing site and every member page. The original Alex fit assessment uses its existing signed-URL route. See ../COMBINED-SITE.md.
