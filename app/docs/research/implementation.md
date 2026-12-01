# Consolidated research implementation

One research engine is embedded in the existing desktop/server workspace. The separate historical section was removed. Existing #backtests links resolve to the workspace and activate Research. The phone is a companion setup/risk view with a link to the same research record. All eight source curves and metadata remain downloadable.

Only the desktop artifact uses the existing logo palette: cyan #22D3EE, blue #2E6BFF, violet #9A46F2 and magenta #E93DF0. Readable chart strokes use theme-adjusted blue/violet. Rest-of-page tokens are unchanged.

## Dependencies selected

- d3-scale and d3-shape: small geometry modules. React owns the SVG DOM; ResizeObserver recalculates scale ranges from the actual container width. Each chart uses one data path with every observation, fixed readable axis fonts and a keyboard/touch slider. No graph animation is required to understand a result.
- PapaParse: strict CSV ingestion that handles quoted values and parsing errors. Files are size bounded, validated and held only in local state.
- Web Worker: 1,000-path bootstrap computation stays off the main thread and terminates on unmount or configuration change. Runs are explicit, never auto-generated in hidden tabs.
- Existing React, TypeScript, GSAP and shared button components are retained.

D3 reference: https://d3js.org/d3-scale/linear and https://d3js.org/d3-shape
PapaParse reference: https://www.papaparse.com/docs

The requested algorithmic-art principles inform repeatable seeds; decorative generated curves were not used as data. AI Gateway and MCP Builder were reviewed for later service integration; no LLM or MCP service is needed for deterministic financial arithmetic. AI Elements remains relevant to the separate Oracle and voice intake work, not this evidence chart. A second chart framework, full LEAN runtime and p5 canvas would add weight without improving this browser artifact.

## Future research pipeline

Evaluate arch for offline bootstrap sensitivity and confidence-interval studies; it documents stationary, circular and moving-block assumptions. Evaluate QuantConnect LEAN for separately versioned paper-forward execution once strategy code and a supported adapter exist. These repositories were researched, not represented as installed or connected services. Bootstrap resampling cannot replace that pipeline.

## Validation commands

node scripts/validate-backtests.cjs
node scripts/test-research.cjs
npm run build

The numerical tests cover cents arithmetic, zero-origin drawdown, seed reproducibility, changing seeds, ordered percentiles, bounds, deterministic all-win/all-loss series, monotonic added-cost sensitivity and invalid/prospective CSV records.
