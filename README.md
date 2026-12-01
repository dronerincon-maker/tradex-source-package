# TradeX app and workspace source

Private handoff of the editable TradeX app and standalone member workspace. These are source snapshots from 2 December 2026, not a live trading system or a production deployment.

| Folder | Source | Start locally |
| --- | --- | --- |
| `app/` | TradeXLabs `site/` app | `cd app && npm ci && npm run dev` (port 3100) |
| `workspace/` | Standalone `tradex-workspace/` | `cd workspace && corepack pnpm install && corepack pnpm dev` (port 3002) |

The app and workspace are separate Next.js projects. Each has its own package manifest, lockfile, README, tests, and setup documentation. The workspace runs in preview mode without provider credentials. See `workspace/docs/ORACLE-SETUP.md` for Clerk, Supabase, and Prop Oracle setup. The app's provider setup is documented under `app/docs/`.

Local `.env` files, credentials, build output, dependencies, and unrelated TradeGPT or TradeXLabs business vault material are excluded. Set provider values in a local `.env.local` from the setup docs and keep it out of Git. Historical examples and simulated data in this source do not establish live execution or performance.

Validation at packaging: workspace tests passed (52/52). App tests passed 143/144; the remaining public knowledge transport test expected a citation from evidence whose review date has expired. The live path correctly returned zero citations. Refresh the underlying evidence before changing that safety behavior.
