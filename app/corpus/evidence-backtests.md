# Backtest evidence packages

Evidence type: backtested result. Method: platform strategy backtest exports (NinjaTrader 8 or TradeStation), trade by trade, recomputed from the trade list before publication. Limitation: hypothetical performance has inherent limitations and does not represent actual trading; it does not predict future results.

## QuantORB 3.1 on NinjaTrader 8

Run key: nt_orb. Instrument: MNQ. Bars: 15-minute. Strategy label in export: QuantORBMeta v3.1. Period: 2019-05-06 to 2026-05-22. Closed trades: 2176.

Net of modelled costs: net profit $55,636.50, profit factor 1.14, max drawdown -$21,070.40 (closed-trade peak to trough), 1736 winning trades, 440 losing trades, 0 even trades.

Gross of costs (comparison only, not a result): net profit $103,678.50, profit factor 1.27, max drawdown -$14,094.00.

Cost model: commission per the NinjaTrader Brokerage Monthly template; slippage is not modelled. Position size varies per trade under a risk-per-trade rule.

Known trap: the settings file lists a 1 January 2013 start date, but the first trade is 2019-05-06. Commission drag on this run is large: gross $103,678.50 becomes $55,636.50 net.

The platform's "percent profitable" row is exported but is not published as a rate; profit factor and drawdown are the honest summary. Source files: Copy of PerformanceSumarry.csv, Copy of PerformanceSumarryCommisions.csv, Copy of TradesList.csv, Copy of TradesListCommisions.csv, Copy of Settings.csv, Copy of 3.1EquityCurve.png, Copy of CommissionsEquityCurve.png in folder "DATA for ORB 3.1 (ninjatrader)".

## Quant PIVOTS on NinjaTrader 8

Run key: nt_piv. Instrument: MNQ. Bars: 1-minute. Strategy label in export: QuantPivot. Period: 2020-05-26 to 2026-06-18. Closed trades: 978.

Net of modelled costs: net profit $39,009.80, profit factor 1.34, max drawdown -$4,907.40 (closed-trade peak to trough), 279 winning trades, 699 losing trades, 0 even trades.

Gross of costs (comparison only, not a result): net profit $46,055.00, profit factor 1.42, max drawdown -$4,317.00.

Cost model: commission per the NinjaTrader Brokerage Monthly template; slippage is not modelled. Position size varies per trade under a risk-per-trade rule.

The platform's "percent profitable" row is exported but is not published as a rate; profit factor and drawdown are the honest summary. Source files: PerformanceSummaryPivots(Commissions).csv, PerformanceSummaryPivots(NoCommissions).csv, TradesListPivots(Commissions).csv, TradesListPivots(NoCommissions).csv, Pivots(Commisions).png, Pivots(NoCommisions).png in folder "Data for Pivots (ninjatrader & tradestation)".

## Quant PIVOTS + ORB on NinjaTrader 8

Run key: nt_meta. Instrument: MNQ. Bars: 1-minute. Strategy label in export: QuantPivot (meta: pivot + ORB entries). Period: 2020-05-26 to 2026-06-18. Closed trades: 1959.

Net of modelled costs: net profit $83,560.60, profit factor 1.38, max drawdown -$6,619.50 (closed-trade peak to trough), 615 winning trades, 1344 losing trades, 0 even trades.

Gross of costs (comparison only, not a result): net profit $94,734.50, profit factor 1.44, max drawdown -$5,993.00.

Cost model: commission per the NinjaTrader Brokerage Monthly template; slippage is not modelled. Position size varies per trade under a risk-per-trade rule.

The platform's "percent profitable" row is exported but is not published as a rate; profit factor and drawdown are the honest summary. Source files: QuantPivotMeta/PerformanceSummaryQuantPivot(NoCommissions1).csv, QuantPivotMeta/PerformanceSummaryTradesListQuantPivot(Commissions1).csv, QuantPivotMeta/TradesListQuantPivot(Commissions1).csv, QuantPivotMeta/TradesListQuantPivot(NoCommissions1).csv, QuantPivotMeta/QuantPivot(Commisions1).png, QuantPivotMeta/QuantPivot(NoCommisions1).png in folder "Data for Pivots (ninjatrader & tradestation)".

## Quant PIVOTS on TradeStation

Run key: ts_piv. Instrument: @MNQ continuous. Bars: 1-minute. Strategy label in export: QuantPivot_v2.4 (On). Period: 2020-02-10 to 2026-07-01. Closed trades: 1084.

Net of modelled costs: net profit $187,590.00, profit factor 1.68, max drawdown -$16,620.50 (closed-trade peak to trough), 253 winning trades, 831 losing trades, 0 even trades.

Gross of costs (comparison only, not a result): net profit $191,391.50, profit factor 1.7, max drawdown -$16,194.50.

Cost model: the TradeStation "Commissions" workbook models slippage only; its commission field is zero, so both views are gross of commission. Sizing is a fixed 10 contracts, so dollar figures are not comparable with the NinjaTrader run of the same system.

The platform's "percent profitable" row is exported but is not published as a rate; profit factor and drawdown are the honest summary. Source files: TradeStation/Commisions/TradeStationPivots(Commisions).xlsx, TradeStation/NoCommisions/Pivot.xlsx, TradeStation/Commisions/TradeStationPivots(Commisions).png, TradeStation/NoCommisions/TradeStationPivot.png in folder "Data for Pivots (ninjatrader & tradestation)".

## Quant PIVOTS + ORB on TradeStation

Run key: ts_meta. Instrument: @MNQ continuous. Bars: 1-minute. Strategy label in export: QuantPivot_v2.4 (On). Period: 2020-02-10 to 2026-07-01. Closed trades: 2386.

Net of modelled costs: net profit $342,586.50, profit factor 1.58, max drawdown -$17,564.50 (closed-trade peak to trough), 709 winning trades, 1676 losing trades, 1 even trades.

Gross of costs (comparison only, not a result): net profit $349,594.00, profit factor 1.6, max drawdown -$16,985.00.

Cost model: the TradeStation "Commissions" workbook models slippage only; its commission field is zero, so both views are gross of commission. Sizing is a fixed 10 contracts, so dollar figures are not comparable with the NinjaTrader run of the same system.

The platform's "percent profitable" row is exported but is not published as a rate; profit factor and drawdown are the honest summary. Source files: TradeStation/Commisions/QuantPivot(Commisions1).xlsx, TradeStation/NoCommisions/QuantPivot.xlsx, TradeStation/Commisions/TradeStationQuantPivot(Commisions).png, TradeStation/NoCommisions/TradeStationQuantPivot.png in folder "Data for Pivots (ninjatrader & tradestation)".

## QuantORB 4.1 on NinjaTrader 8

Run key: nt_orb41. Instrument: MNQ. Bars: 15-minute. Strategy label in export: QuantORBMeta (4.1 export). Period: 2020-06-01 to 2026-06-29. Closed trades: 1862.

Net of modelled costs: net profit $58,563.50, profit factor 1.2, max drawdown -$5,585.90 (closed-trade peak to trough), 928 winning trades, 934 losing trades, 0 even trades.

Gross of costs (comparison only, not a result): net profit $67,037.50, profit factor 1.24, max drawdown -$5,356.00.

Cost model: commission per the NinjaTrader Brokerage Monthly template; slippage is not modelled. Position size varies per trade under a risk-per-trade rule.

The platform's "percent profitable" row is exported but is not published as a rate; profit factor and drawdown are the honest summary. Source files: TradesListQuantORB4.1(Commissions).csv, TradesListQuantORB4.1(NoCommissions).csv, PerformanceSummaryTradesListQuantORB4.1(Commissions).csv, PerformanceSummaryTradesListQuantORB4.1(NoCommissions).csv, QuantORB_4.1(Commisions).png, QuantORB_4.1(NoCommisions).png in folder "Data for ORB 4.1 (ninjatrader)".

## Skool Run on NinjaTrader 8

Run key: nt_skool. Instrument: MNQ. Bars: 1-minute. Strategy label in export: QuantPivot, ORB entries only (Skool Run export). Period: 2020-05-26 to 2026-06-18. Closed trades: 1248.

Net of modelled costs: net profit $54,485.70, profit factor 1.38, max drawdown -$4,850.30 (closed-trade peak to trough), 431 winning trades, 817 losing trades, 0 even trades.

Gross of costs (comparison only, not a result): net profit $59,743.00, profit factor 1.42, max drawdown -$4,808.50.

Cost model: commission per the NinjaTrader Brokerage Monthly template; slippage is not modelled. Position size varies per trade under a risk-per-trade rule.

The platform's "percent profitable" row is exported but is not published as a rate; profit factor and drawdown are the honest summary. Source files: TradesListSkoolRun(Commissions).csv, TradesListSkoolRun(NoCommissions).csv, PerformanceSummaryTradesListSkoolRun(Commissions).csv, PerformanceSummary(NoCommissions).csv, SkoolRun(Commisions).png, SkoolRun(NoCommisions).png in folder "Data for SKOOL RUN (ninjatrader & tradestation)".

## Skool Run on TradeStation

Run key: ts_skool. Instrument: @MNQ continuous. Bars: 1-minute. Strategy label in export: QuantPivot, ORB entries only (Skool Run export). Period: 2020-02-10 to 2026-06-22. Closed trades: 1325.

Net of modelled costs: net profit $159,655.00, profit factor 1.5, max drawdown -$10,131.50 (closed-trade peak to trough), 458 winning trades, 866 losing trades, 1 even trades.

Gross of costs (comparison only, not a result): net profit $162,923.50, profit factor 1.52, max drawdown -$9,845.50.

Cost model: the TradeStation "Commissions" workbook models slippage only; its commission field is zero, so both views are gross of commission. Sizing is a fixed 10 contracts, so dollar figures are not comparable with the NinjaTrader run of the same system.

The platform's "percent profitable" row is exported but is not published as a rate; profit factor and drawdown are the honest summary. Source files: QuantSkoolRun(Commisions).xlsx, QuantSkoolRun.xlsx, TradeStationSkoolRun(Comisions).png, TradeStationSkoolRun.png in folder "Data for SKOOL RUN (ninjatrader & tradestation)".

## Suite context

The five NinjaTrader runs net of costs (QuantORB 4.1, Quant Pivots II, Session Run, Quant Pivots I, QuantORB 3.1) are the funnel's verified set: 8,223 closed trades and $291,256.10 net. Drawdown is never summed across systems. TradeStation and NinjaTrader figures are never presented side by side as comparable.
