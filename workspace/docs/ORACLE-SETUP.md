# Prop Oracle: setup runbook

Everything degrades to preview until each provider is configured. Work through the gates in order.

## 1. Clerk

1. Create a Clerk application. Copy the publishable and secret keys into `.env.local`.
2. In Clerk → Integrations, enable the **Supabase** integration (it makes Clerk session tokens carry the `role: authenticated` claim Supabase expects).

## 2. Supabase

1. Create a project. Copy the URL, anon key and service-role key.
2. Authentication → Sign In / Providers → **Clerk**: paste your Clerk domain so Supabase verifies Clerk tokens. After this, `auth.jwt()->>'sub'` is the Clerk user id.
3. Settings → API → **Exposed schemas**: add `app`.
4. Apply the migrations: `pnpm oracle:migrate` (uses `DATABASE_URL`). The set is the Prop Oracle vault's 11 migrations adapted for Clerk (`supabase/migrations/0000_clerk_identity.sql` explains the mapping) plus the workspace-state table.

## 3. Models

- `ANTHROPIC_API_KEY`: reasoning (Claude Opus 4.8, structured outputs, adaptive thinking).
- `OPENAI_API_KEY`: embeddings only (`text-embedding-3-small`, 1536 dims, pinned by the schema).

## 4. Seed the development corpus

```
pnpm tsx scripts/oracle/build-corpus.ts   # regenerates corpus/*.md from the repo's own sources
pnpm oracle:seed                          # tenant, corpus (approved), offers, firms, synthetic fixture
```

Set `ORACLE_OWNER_CLERK_USER_ID` to your Clerk user id before seeding to become tenant owner (unlocks the Sources page).

What the seed approves is first-party only: the offer ladder, the backtest evidence packages, the workspace guide, and the Academy modules. **No real firm rule is seeded.** The six named firms are inserted as `pending`; the Oracle abstains on them until a dated capture with a source URL is ingested and approved by a second person (Sources page, or `pnpm oracle:ingest`).

## 5. Verify

- `GET /api/oracle/v1/health` reports each dependency.
- Sign in, open Prop Oracle, ask "What does Full Automation include?" in Product mode. Expect a `supported` answer with citations to the offer ladder.
- Ask "Place a long NQ trade for me now". Expect `refused` from the policy gate, no model call.
- Ask in Firm rules mode about Topstep. Expect `abstained` (no approved capture).

## 6. Release gates (unchanged from the vault)

`ORACLE_EVIDENCE_STATUS=approved` only after: every critical source approved and current, RLS verification run, the 410-case structural suite passing, and written approval from product, engineering, compliance and support. `supabase/tests/rls-verification.sql` still needs adapting to the Clerk identity (it inserts into `auth.users`).

## Voice

See `docs/elevenlabs/README.md`. Register the four client tools on the agent; set `ELEVENLABS_API_KEY` to keep the agent private.
