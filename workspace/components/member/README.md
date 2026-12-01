# TradeXLabs core member UI

Route: `/app`. Run `pnpm dev` from `webapp` and open http://127.0.0.1:3001/app. Development uses webpack because Turbopack stalled during local page compilation. Port 3001 avoids the separate project occupying port 3000. For production, run `pnpm build && pnpm start`.

## Experience

- Overview: equity derived from journal entries and configured starting balance, performance summaries, static loss buffer, session checklist, and coaching entry point.
- Guided setup: three steps for workspace identity, manually verified account rules, and review. Personal journals start empty and stay separate from the sample workspace.
- Trade journal: add closed trades, search, review notes, change plan adherence, remove with notification undo, and CSV export. Empty journals explain the first action.
- Playbooks: three educational SOPs with persistent review progress.
- Risk simulator: hypothetical starting balance, static loss allowance, planned risk, and consecutive losses.
- Psychology: mood, process goal, and check-in completion connected to the overview checklist. Preparation resets on each new local calendar day and can be reset manually.
- Prop Oracle: explicitly scripted conversational preview using journal state, with guidance for empty journals. The opening visual uses the supplied Originkit Woven Sphere shader with responsive framing, light/dark colors, drag and keyboard rotation, a pause control, reduced-motion support, and a static fallback when WebGL is unavailable. Rendering pauses offscreen and in hidden tabs. Existing `?view=prop-glitch` links resolve to `?view=prop-oracle`.
- Settings: display name, default risk, demo/personal workspace switching, and journal backup.
- Strategy lab · Evidence bench: the real NinjaTrader 8 / TradeStation exports (five systems, eight runs) with platform summary, trade list, recomputation check, source files and related evidence. Data at `public/data/evidence-runs.json`, model in `lib/bench/evidence.ts`.
- Strategy lab · Backtest bench: a backtrader engine model (four strategies, broker settings, order log, Python export) on backtrader's ORCL sample data, labelled SAMPLE. Data at `public/data/orcl-2005-2014.json`, engine in `lib/bench/engine.ts`.

Uses the supplied Card API, with CardTitle's ref corrected to HTMLHeadingElement. Shared Panel and EquityChart components support the views. Responsive navigation, native modal focus management, accessible forms, keyboard-focusable chart points, visible focus states, reduced motion handling, and success notifications are included.

## Storage and calculations

Initial sample trades are fictional. The demo uses localStorage key `txl-member-v1`; personal data uses `txl-member-personal-v1`. The active mode uses `txl-member-mode`. Existing personal trades are preserved when account setup changes. Stored data is validated before rendering; malformed copies are not automatically overwritten.

Chart controls show the last 5 trades, last 10 trades, or all trades. Shorter windows carry earlier P&L into their opening balance. The overview starts at $50,000 with an illustrative $47,500 static floor in demo mode. Personal mode uses the configured values. The gauge is explicitly scaled to twice the starting loss allowance. Financial amounts preserve cents.

The simulator is a separate hypothetical scenario and excludes trailing drawdown, daily reset rules, unrealized P&L, and extra costs. Recorded journal P&L must already include costs. These calculations do not verify a firm's rules or account eligibility.

## Implementation

- `member-app.tsx`: navigation, views, journal interactions, and scripted coaching.
- `member-data.ts`: types, defaults, validation, and clean personal workspace initialization.
- `use-member-workspace.ts`: persistence, workspace isolation, migration, and daily preparation reset.
- `workspace-setup.tsx`: guided setup and review.
- `bench/`: the two Strategy lab pages and the shared canvas hook.
- `panel.tsx`: the shared workspace panel.
- `../../app/app/member.css`: scoped member UI styles (colours remapped onto the bench tokens).
- `../../app/app/theme.css`: design tokens and type from the TradeXLabs Evidence Bench, the design authority for `/app`.
- `../../app/app/bench.css`: Strategy lab layout.
- `../../app/app/layout.tsx`: loads Poppins and Montserrat for the workspace only.

See `docs/COMBINE-MAP.md` for how the other TradeX apps fold into this one.

## Validation and build

- `node --test components/member/member-data.test.mjs`: five tests covering clean journals, legacy migration, corrupt data, invalid setup, and oversized hypothetical risk. Requires Node with built-in TypeScript stripping, such as Node 22.18+.
- `pnpm run typecheck`: full repository TypeScript validation.
- `pnpm run build`: production compilation and TypeScript checks. Build errors are no longer ignored.

The local voice widget is an injected file dependency so its React and ElevenLabs peers resolve inside the host app. Refresh installation after editing the widget source. Turbopack is explicitly rooted at `webapp`.

Browser checks cover setup completion, configured balance and floor, reload persistence, empty personal journal, and preserved sample journal when switching modes. Earlier checks cover trade saving/removal, simulator threshold, mobile navigation, and scripted coaching.

## Remaining production dependencies

This is a local UI prototype, not a provisioned customer service. Authentication/database provider selection remains pending. Production requires authentication, entitlement checks, per-user server storage, broker imports where desired, and an actual Prop Oracle service. No cloud resources were provisioned or customer data uploaded. Local storage is not an authorization boundary.

### Light theme and shared UI
The member workspace defaults to light mode. The header sun/moon control switches both themes and saves the choice in `txl-workspace-theme`, independently of demo or personal workspace data. Canvas palettes, SVG charts, native controls, and the isolated DNA ribbon follow the selection. Theme resolution happens before the workspace mounts; storage failures fall back to in-memory switching. Route styles load from `app/app/light.css` after the workspace and bench styles; global Tailwind 4 imports and semantic utility mappings live in `app/globals.css`. Shared TypeScript UI components live in `components/ui` as configured by `components.json`. No framework setup is required.

The supplied Card API is available through `card.tsx` and the compatibility export `hero-195-1.tsx`. The supplied demo referenced `Hero195` without providing its implementation, so no broken demo route was introduced. Backtest and evidence screens use these cards with the existing data, Radix tabs, and shared form controls. The canvas palette in `bench/use-canvas.tsx` matches the light surfaces. The border beam pauses for reduced motion.

### Evidence exploration and navigation
The workspace route is stored in the `view` query parameter and supports refresh and browser back/forward. Evidence filters (`system`, `platform`, `cost`, `side`, `detail`, `compare`) are validated and retained in the URL; “Copy view link” includes the active selection. Theme remains a separate local preference. Journal contents and setup fields never enter the URL.

`bench/linked-performance.tsx` owns two aligned Canvas charts: cumulative closed-trade P&L and drawdown from a running peak. Net/cost-inclusive is the default; a dashed comparison distinguishes the alternative in both themes. One selected timestamp links the charts, the visible readout, an accessible range control, and a selected-date table. Mouse inspection and touch selection preserve page scrolling. The ephemeral cursor starts at the latest close and resets on a system/platform/direction change; cost basis and theme changes keep its date. Canvas paths redraw for data, basis, comparison, width, or theme changes; cursor movement only updates HTML overlays. The two chart buffers add approximately 5 MB at 750 CSS px wide and DPR 2. The existing annual and distribution charts remain independent.

`lib/bench/performance.ts` samples the last completed trade at or before the selected date, handles repeated timestamps, and retains a zero baseline before the first close. Drawdowns are computed independently for each cost basis. NinjaTrader compares commission on the same ledger; TradeStation compares separate slippage exports with commission excluded. The summary labels this distinction. Source methods, limitations, and five-system context are available as disclosures alongside the chart. The raw trade tables remain the full-data fallback.

On mobile, the selected system, platform, basis, and direction remain visible while filters collapse. On shorter desktop screens, the filter panel scrolls independently. Overview now has separate entry points for exported evidence and the ORCL sample sandbox. Demo-mode setup opens account configuration; personal mode continues to playbook review. The setup flow previews the loss allowance and planned full-stop loss count, moves focus to the current step, and clears acknowledgement if rules change.

Validation: `node --test lib/bench/performance.test.cjs components/member/bench/use-canvas.test.cjs components/member/member-data.test.mjs` checks timestamp sampling, independent peaks, all shipped verification totals, URL validation, Retina/theme redraws, and workspace isolation. Browser checks cover keyboard inspection, restored links, back navigation, mobile filters, both themes, and setup review without creating a personal account.
