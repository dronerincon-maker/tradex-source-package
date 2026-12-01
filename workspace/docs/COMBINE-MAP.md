# TradeXLabs — combination map

`webapp/` (this repo, dev at http://127.0.0.1:3001) is the single app every TradeX
surface is being folded into. `/app` is the operator workspace and the hub; the
**Evidence Bench** (claude.ai artifact 2d61621d) is the design authority for the
workspace: its tokens (`app/app/theme.css`), type (Poppins / Montserrat / Geist
Mono, `app/app/layout.tsx`), 3px radii, hairline borders, provenance chips and
label → method → limitation discipline.

Status as of 2026-09-08.

## Already inside webapp

| Surface | Route / location | Origin | Notes |
|---|---|---|---|
| Operator workspace | `/app` · `components/member/*` | v0 build + this repo | Journal, playbooks, risk sim, psychology, Prop Oracle preview, settings. Reskinned to bench tokens (member.css remapped; theme.css carries tokens + overrides). |
| **Evidence bench** | `/app` → Strategy lab · `components/member/bench/evidence-bench.tsx`, `lib/bench/evidence.ts`, `public/data/evidence-runs.json` | claude.ai artifact 2d61621d (8 Sep) | Eight NT/TS exports, five systems, recomputation, verification, source, related evidence. Copy carried verbatim incl. the traps (TS slippage-not-commission, ORB 2013 start date, percent-profitable not a claim). |
| **Backtest bench** | `/app` → Strategy lab · `components/member/bench/backtest-bench.tsx`, `lib/bench/engine.ts`, `public/data/orcl-2005-2014.json` | claude.ai artifact d6cca386 (Backtrader Bench) | backtrader engine model, 4 strategies, order log, Python export. ORCL sample data, labelled SAMPLE · not a TradeX system. Reference parity 11,101.25 retained. |
| Founder Pro funnel | `/` · `components/funnel/*` | v0 + immersion kit + voice agent | Includes DrawdownSurvival, PropOracle, VoiceConcierge (from `../voice-agent`), OperatorStandardReveal. |
| Institutional | `/institutional` · `components/institutional/*` | v0 | Founding seats via `app/actions/founding.ts` (pg). |
| Operator sequence | `/operator-sequence` | MacBook frame-sequence drop | Preview route. |
| Proof data | `lib/backtest-data.ts` | `../immersion/lib/backtest-data.ts` (identical) | Single source for funnel proof figures. Evidence bench data supersedes it for anything published; reconcile before launch. |

## Sibling folders in `~/Documents/Claude/Projects/TradeXLabs/` — merge targets

| Folder | What it is | Target in webapp | Status |
|---|---|---|---|
| `immersion/` | 13 immersive kit components + tokens + `ImmersionPage.example.tsx` | New route `app/(immersion)/page.tsx` per `../TradeXLabs-Integration-Prompt.md` | **Partially ported** (DrawdownSurvivalHUD, PropOracleSection, LenisProvider live in `components/funnel`). WorldBackground, BootSequence, CustomCursor, SectionIndexRail, HeroCommandCenter, BacktestingEngineArtifact, FailurePatternScanner, TraderProgressionHUD, SoundToggle not yet mounted. |
| `tradex-os/` (`dashboard.tsx`, `lib/tradex-data.ts`, `src/`) | "TradeX OS" operator command center, a second member-portal design (kill switch, session HUD, firm matrix, ladder, Prop Oracle) | Fold its unique modules into `/app`: Session HUD + kill switch → Overview; FIRMS matrix → new "Firm rules" page; LADDER → Settings/membership. | **Not merged. Design decision needed**: it is a competing portal, not a component drop. Its data file has SIMULATED session figures stamped DEMO. |
| `tradex-rewind/` | Rewind funnel package v2 (CandleChart engine, hero, gate, replay, tier rungs) + `INTEGRATE.md` | Funnel `/` or a `/rewind` variant | Not merged here; already integrated into `~/tradexlabs-funnel`. Do not build twice. |
| `voice-agent/` | ElevenLabs Fit Concierge: SQL, edge functions, widget, KB | Already wired (`voice-concierge-section.tsx`, `app/api/voice/*`) | Done for the widget; backend not deployed (needs keys). |
| `design-system/` | Brand direction, tokens, HudCard/Button/Eyebrow/SectionShell, high-ticket deck | Compare against `theme.css`; adopt HudCard/Eyebrow if they beat the bench chips | Reference only. Bench tokens win for `/app`. |
| `mid-ticket/spline`, `mid-ticket/jitter` | Spline 3D assets (LadderRung3D, KillSwitch3D), Jitter SVG data-motion pack | Funnel / OS hero moments | Asset packs; five of six Jitter scenes carry figures that disagree with the exports. Re-render before use. |
| `sales/cluely`, `sales/TradeX-Closer-RAG.md` | Closer KB, objection bank, compliance guardrails, call card | Internal closer tool — separate surface or gated route | Not an app; documents. |
| `low-ticket/` | Back-end platform spec (intake, SOP engine, payout calc, account tracking) | This is the spec for `/app`'s next modules | Spec only. `/app` already covers journal + risk; intake/SOP/payout are open. |
| `hero-3d/`, `higgsfield-ads/` | Rendered hero video + ad creatives | `public/` when placed | Assets. |
| `tradex-vault/` | Obsidian vault | — | Knowledge, not code. |

## Home-directory repos (other Vercel projects)

`~/tradex-os` (canonical marketing app: `/`, `/pro`, `/institutional`, `/academy`,
`/brand`), `~/tradexlabs-funnel` (+ lab / playground / lab-hero forks),
`~/TradeXremixmid`, `~/tradex-funnel`, `~/tradexlabs-lms`. Each is its own deploy.
Folding them into this webapp means: `/academy` (Clerk-guarded, data-driven LMS
port) → `/app` learning module; `/brand` hub → internal route; the funnels stay
separate deploys until an owner decides which funnel is canonical.

## Rules that travel with the merge

- Bench tokens are the palette for anything inside `/app`. Funnel routes keep their own type per the open Poppins-vs-Geist conflict; do not harmonise.
- Every performance figure inside `/app` is labelled Backtested / Sample, carries method + limitation, and traces to a file in `public/data/`. `lib/backtest-data.ts` figures must match `evidence-runs.json` before launch.
- Percent-profitable is never shown as a rate. Drawdown is never summed across systems. TS and NT figures are never side by side as comparable.
- `/app` is a local prototype: no auth, no server storage, localStorage only.
