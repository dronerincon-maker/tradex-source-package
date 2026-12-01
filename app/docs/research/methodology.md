# TradeXLabs research workspace

As of September 7, 2026. Historical data supplied by the user. These are hypothetical tests, not live account results or predictions.

## Historical coverage and audit

Four ORB/PIVOTS research series, eight complete net/gross curves, and 13,950 trade observations across the paired curves are retained. Each trade observation is displayed without downsampling. Each chart adds a zero-P&L origin before the first trade. The horizontal axis counts closed trades, not elapsed time; the inspector provides the supplied exit date.

Source files: `backtest-data.ts` and `backtest-equity.json` from TradeXremixmid. Copies supplied in tradex-funnel have matching SHA-256 hashes. The source hashes and individual results are in `backtest-provenance.json`.

Audit checks: finite values, real calendar dates, nondecreasing exit dates, trade counts, ending P&L, maximum closed-trade drawdown, win rate, average trade, profit factor, paired net/gross dates and total commission differences. Monetary deltas are computed in integer cents. Win rate counts strictly positive trades. Profit factor is positive trade P&L divided by the absolute negative trade P&L. Summary values reconcile to their displayed rounding.

This verifies internal consistency only. Original platform trade exports have not been independently verified. Sharpe and profit-per-month are preserved as source-reported metadata; their calculation conventions are not supplied. The exact mapping of research strategy versions to installed Founder Pro versions is not confirmed. Skool Run is excluded from this ORB/PIVOTS presentation.

## Monte Carlo: a conditional stress experiment

The source is the chosen strategy's full closed-trade dollar increments, computed from cumulative P&L. The selected net/gross commission basis applies to all runs. Optional additional cost is deducted from each resampled trade and is a dollar sensitivity assumption, not a modeled fill or measured slippage estimate.

The stationary bootstrap samples circular, contiguous blocks. The first source index is uniform. After each trade, start a new uniformly chosen block with probability 1 / mean block length; otherwise advance to the next source trade, wrapping at the end. Mean block lengths of five and ten preserve some short-range order. A block length of one is independent sampling with replacement. Block length is a user-selected sensitivity parameter, not an estimated optimum.

Each experiment uses 1,000 paths over 100, 250 or 500 trades. All paths start at zero P&L. Dollar amounts are accumulated in integer cents. The seeded Mulberry32 generator and all settings are included with exported results. A Web Worker runs calculations locally; no trade data is sent to a server. Each run exports all path endpoints, all maximum drawdowns and the pointwise percentile bands, along with the source hash.

Percentiles use linear interpolation at index (n - 1) * p on sorted samples. The chart shows median and pointwise 5th/95th percentiles. A pointwise envelope is not a simultaneous confidence band or a guarantee that a future path will stay inside it. The percentage of paths ending below zero is a descriptive frequency within this particular experiment, not an estimated real-world probability of loss. The 95th-percentile maximum drawdown is computed from each path's peak-to-trough closed-trade dollar decline, including the initial zero origin.

Limitations: the model assumes the historical trade distribution and sampled local dependence remain relevant. It cannot generate unseen market regimes or tail events absent from the sample. There is no compounding, starting account equity, contract sizing, capital adequacy, margin, trailing threshold, payout or prop-firm rule model. Intratrade risk is unavailable. Strategies are analyzed separately because their windows differ and cross-strategy trade alignment is not supplied. The simulation does not rerun strategy code and is not a forward or walk-forward test.

Method reference: arch, Time Series Bootstraps, https://arch.readthedocs.io/en/latest/bootstrap/timeseries-bootstraps.html

## Forward paper-log inspector

No genuine forward record was supplied, so none is published. The local inspector accepts a user-provided CSV only after the user identifies a frozen strategy version and states that the trades were recorded prospectively in paper trading. This attestation does not independently verify the log.

Exactly four columns are required:

- `exit_time`: a valid ISO-8601 timestamp including seconds and timezone, after the selected historical series' final date and no later than the current time.
- `pnl_usd`: realized gross dollar P&L before fees, at most two decimals.
- `commission_usd`: nonnegative fees in dollars, at most two decimals, deducted once by the inspector.
- `strategy_version`: an exact match to the frozen version ID entered above the import.

One row per closed trade, ordered by exit time. A 1 MB / 10,000-row limit bounds browser resource use. Files remain in local component memory and are cleared on mode/strategy changes or leaving the page. No uploads or persistence are performed. Results are labeled user-supplied paper trades, not independently verified. Changing a selection can discard a local log; retain your original CSV.

A genuine forward-testing pipeline still needs timestamped version freezes, a paper-execution adapter, fees and fill records, instrument and contract sizing, market-data provenance, and an append-only event log. A chronological split of existing fitted results would not establish an unseen out-of-sample test. No such claim is made here.

Useful future execution reference: QuantConnect LEAN, https://github.com/QuantConnect/Lean. Its paper environment uses simulated fills and must be reconciled against live execution before making claims: https://www.quantconnect.com/docs/v2/cloud-platform/live-trading/brokerages/quantconnect-paper-trading

## Reading the evidence

Hypothetical historical results use hindsight and cannot fully capture live execution or financial risk. Past performance does not guarantee future profit, funded status, evaluation outcomes or payouts. TradeXLabs provides software, infrastructure and education. Assess your workflow and risk ownership before applying for access.

## Additional source review and risk diagnostics

The September 7 asset review identified an older webapp copy with downsampled and rounded ORB-only curves. It is not used for trade-level inference. The full-resolution source remains authoritative for this workspace. The All4Combo report describes different sleeves over June 2016 to June 2026, mixes commission-adjusted and zero-commission sleeves, and omits its underlying 7,840-trade ledger. Its headline totals, combined drawdown and correlation matrix are not blended into these four research series. The illustrative HTML equity shape and animated promotional statistics are not numerical source data.

Historical risk diagnostics are computed from the displayed full series: the longest strictly negative trade streak (a breakeven breaks the streak), the worst closed trade, and the sum of the ten largest positive trade P&Ls divided by total P&L when total P&L is positive. This concentration ratio can exceed 100%. Annual P&L uses the year of each supplied exit date. Every year's trade count and dollar total reconcile to the complete series; first and last years may be partial.

Build checks reject changed source hashes until the replacement snapshot is explicitly audited. Simulation exports include the data, math implementation and package-lock hashes plus the method version and dependency specifications. These hashes document reproducibility of this viewer, not a missing original strategy execution manifest.
