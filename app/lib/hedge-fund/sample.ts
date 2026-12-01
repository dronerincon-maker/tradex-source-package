import type { ResearchResult } from './contracts'

// Fictional interface data. Never presented as an engine run or market evidence.
export const SAMPLE_RESEARCH: ResearchResult = {
  sample: true, fund: 'Example research desk', asOf: '2025-01-31', universe: ['AAPL', 'MSFT'], mode: 'backtest', capital: 50000, nav: 51420,
  dates: ['2025-01-03', '2025-01-10', '2025-01-17', '2025-01-24', '2025-01-31'],
  curve: [50000, 50580, 50260, 51010, 51420], benchmark: [50000, 50280, 49920, 50410, 50760],
  model: 'Interface preview', version: '2.2.0', clamps: 2, skipped: [], weights: { AAPL: 0.10, MSFT: 0.10 },
  signals: [
    { model_name: 'graham', ticker: 'AAPL', value: -0.32, reasoning: 'Example thesis: the valuation leaves too little margin for earnings disappointment. A durable business can still be an unattractive price.', abstained: false },
    { model_name: 'buffett', ticker: 'AAPL', value: 0.72, reasoning: 'Example thesis: recurring demand and cash generation support the business-quality case. The thesis still depends on price and future execution.', abstained: false },
    { model_name: 'munger', ticker: 'AAPL', value: 0.48, reasoning: 'Example thesis: customer retention supports the quality assessment; concentration and valuation remain reasons to limit exposure.', abstained: false },
    { model_name: 'pead', ticker: 'AAPL', value: 0, reasoning: 'Example: no qualifying earnings event in the observation window. The model contributes no directional view.', abstained: false },
    { model_name: 'graham', ticker: 'MSFT', value: -0.18, reasoning: 'Example thesis: require a wider valuation buffer before increasing exposure.', abstained: false },
    { model_name: 'buffett', ticker: 'MSFT', value: 0.61, reasoning: 'Example thesis: durable customer relationships support recurring earnings.', abstained: false },
    { model_name: 'munger', ticker: 'MSFT', value: 0.55, reasoning: 'Example thesis: business quality is attractive; position size remains constrained by the mandate.', abstained: false },
    { model_name: 'pead', ticker: 'MSFT', value: 0.27, reasoning: 'Example quantitative signal: a qualifying earnings surprise produces a small positive conviction.', abstained: false },
  ],
}
