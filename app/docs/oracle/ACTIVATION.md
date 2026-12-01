# TradeXremixmid activation

Status recorded 2026-09-26. Canonical application: `site/`. Project reference: `ffomktgfarfrwmjdhrlw`. Supabase restore completed and the management API reports `ACTIVE_HEALTHY`. Database inspection succeeded. Restoration does not activate Oracle answers, approve evidence, enroll members, or connect a broker.

## What was inspected

The restored project has 15 migrations, 34 application tables with RLS enabled, four Supabase Auth users, and zero rows in every application table at inspection. It uses Supabase Auth UUIDs and public Oracle wrapper functions. The local app instead uses Clerk session JWTs, an `app.users` identity registry, and `app.workspace_state`. The histories are different. The remote migration named `0010` is an embedding-model filter, not the local production-state guard.

A zero-row anonymous REST probe returned HTTP 406 / `PGRST106` (`Invalid schema: app`), confirming the app schema is not currently exposed through PostgREST. This is an activation gate, not a reason to loosen grants.

Catalog, original remote migration statements, and column/privilege inventory are saved beside this document in the dated JSON files. These contain schema metadata, not member records or credentials. Their table counts and function definitions are snapshots, not ongoing monitoring.

## Database activation paths

1. **Restored project:** review `supabase/restored-project/20260926132355_restored_clerk_activation.sql`. It preserves existing auth user IDs in a registry, repoints identity foreign keys without deleting users, updates identity calls in the observed functions/policies, adds production approval guards and workspace storage, and locks down development impersonation helpers. Apply this as one named migration after review. Do not run the fresh-install directory or repair migration history by pretending its files were applied.
2. **Fresh database only:** `npm run oracle:migrate -- --status` is read-only. Explicit `--apply` applies the local baseline in order with verified TLS, a concurrency lock, file checksums, and atomic SQL/history commits. Existing schemas without the local ledger and legacy histories without verified hashes stop for reconciliation.
3. **After the restored upgrade:** rerun security advisors, verify RLS on all application tables, and execute the authenticated acceptance checks below. Expose `app` through the Supabase Data API only after its policies are in place. Preserve existing exposed schemas; never expose `private`.

The local fresh baseline fixes the generated full-text expression with the same immutable helper already used remotely, and quotes the reserved `window` column. These are not changes to the restored project's historical migrations.

## Environment contract

Use `.env.example` as the contract. Merge required values into the existing ignored `.env.local` or deployment secrets; do not overwrite the working voice configuration. Public keys are build-time Next.js values, so rebuild after changing them. Local inspection initially found only the existing voice/local-quant configuration. The restored project URL and its enabled publishable key have now been added without overwriting those values. Clerk, database, service-role and Oracle provider credentials are still missing locally. Production deployment variables were not inspected.

| Feature | Configuration | Required verification |
|---|---|---|
| Member identity/storage | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or legacy anon key) | Clerk issuer configured as Supabase third-party auth, JWT role `authenticated`, active operator-provisioned membership, RLS checks |
| Oracle answers | Member configuration plus `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `ORACLE_REASONING_MODEL` | Account-supported model, approved current corpus, cited answer and abstention tests |
| Source ingestion | `SUPABASE_SERVICE_ROLE_KEY`, Supabase URL, `OPENAI_API_KEY` | Server-only credentials, staff authorization, completed ingestion and separate signed-in reviewer |
| Migrations/audit | `DATABASE_URL`, optional `DATABASE_SSL_CA_FILE` | Correct project connection, certificate validation, reviewed migration path |
| Optional support/voice | `SUPPORT_WEBHOOK_URL`, `SUPPORT_WEBHOOK_SECRET`, existing ElevenLabs settings | Confirmed support action; private voice session. Voice connectivity does not establish source readiness |

`EMBEDDING_DIMENSIONS=1536` matches the database. Keep `OPENAI_EMBEDDING_MODEL=text-embedding-3-small` for this corpus version. Production rejects disabled source freshness or enabled synthetic retrieval. `ORACLE_EVIDENCE_STATUS` is only a descriptive UI label. Public health reports configured/unverified dependencies and never infers production readiness from that label. Account/workspace/source-review endpoints do not require model keys; answer generation does.

Run `npm run oracle:preflight` for a secret-free configuration report, and add `-- --database` for read-only database checks. Configuration presence does not prove provider connectivity. No paid provider calls were made during this preparation.

## Identity and member access

Enable the exact Clerk issuer in the Supabase third-party auth integration. Use verified Clerk session tokens, not user metadata or a shared signing secret. Member clients use the publishable key and their own JWT. The service role is limited to controlled ingestion. See [Supabase Clerk integration](https://supabase.com/docs/guides/auth/third-party/clerk).

New sign-ins create their own identity row but receive no automatic membership. A trusted operator must provision the tenant and active membership from verified access entitlement. Never promote a user based on client-supplied roles or accept an email as evidence of purchase. Existing Supabase Auth users are preserved; the upgrade does not assign them new access.

## Source activation

1. Capture the approved first-party source or controlling firm document with its URL, capture/effective dates, content hash, domain and review deadline. The old corpus generator contains a duplicated historical offer ladder and historical evidence wording. It was not run and its output must not be treated as current or approved. Review current vault sources first.
2. Register with `npm run oracle:ingest -- register ...`, then ingest the returned version with `npm run oracle:ingest -- ingest --version <id> --file <capture.md>`. Embedding calls use the configured provider account. Ingestion leaves the version `in_review`; it cannot approve itself.
3. A separate authorized human reviewer signs in and submits the source decision through `/api/oracle/admin/sources`, with a substantive rationale. The CLI cannot impersonate a reviewer. Approval requires a completed ingestion and matching stored chunks; critical sources require a future review deadline. Synthetic sources cannot be approved for activation.
4. Run the member acceptance checks, then release only the reviewed modes/domains. Missing, stale or conflicting evidence must produce abstention. Manual account snapshots remain customer-entered records, not broker-verified balances. DEMO data stays labelled DEMO.

The development seed is restricted to loopback databases with explicit development configuration. It stages sources without approving them. It is not a hosted-project activation command.

## Acceptance checks

1. With two real Clerk test users in separate tenants, verify each can read/write its own workspace/accounts and cannot see or modify the other's records. A user with no active membership and a suspended member must be denied. Test through the Data API as well as the app.
2. Verify source staff cannot ingest another tenant's private version; the ingest route checks visibility with the member JWT before using the service role. The database enforces tenant ownership on source management policies.
3. Verify author self-approval, service-role reviewer impersonation, incomplete ingestion approval, and synthetic production approval are rejected. Check that one independently approved, current source is retrievable; expire it and confirm it becomes unavailable to a member.
4. Ask one source-supported question and one unsupported question. Require correct citations for the first and abstention for the second. Provider keys, issuer settings and approved corpus are prerequisites; these live calls have not been performed.
5. Exercise manual account snapshots and confirmed support actions. Support dispatch remains explicit and audit-backed. No order execution, performance guarantees or fabricated firm rules are part of activation.

## Verification and remaining gates

The isolated PostgreSQL test harness replays both the fresh baseline and all 15 exported remote migrations plus the upgrade. It supplies minimal Supabase auth roles/functions, so it tests SQL and RLS behavior, not Clerk's hosted JWT verification or PostgREST exposure. Run `node scripts/oracle/verify-migrations.mjs` with `ORACLE_TEST_RUNTIME` pointing to an isolated npm prefix containing pinned `@electric-sql/pglite` and `@electric-sql/pglite-pgvector` packages. Exact versions are in `verification-runtime.json`.

Application regressions: `npm test`; TypeScript: `npm run typecheck`. The preflight correctly exits nonzero while required credentials are absent. The upgrade is prepared separately from the fresh-install history. Live acceptance remains gated on the hosted upgrade, provider/Clerk configuration, active memberships and independently approved current sources.

The restored project's advisor reported callable SECURITY DEFINER functions `public.oracle_landing_stats` and `public.rls_auto_enable`, and disabled leaked-password protection. The upgrade revokes client execution of those functions and the development impersonation/embedding helpers. Recheck advisors after applying. If legacy Supabase password login remains enabled, configure [leaked-password protection](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection) as supported by the account; no plan purchase is authorized. See [function-execution advisory guidance](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable).
