'use client';
import {useEffect, useId, useMemo, useRef, useState} from 'react';
import Papa from 'papaparse';
import researchManifest from '@/lib/research-manifest.json';
import {defaultResearchView, readResearchView, researchModes, researchViewUrl, type ResearchView} from '@/lib/research-view';
import {ArrowUpRight, Download, FlaskConical, Link2, Play, Upload} from 'lucide-react';
import {BACKTESTS, type BacktestStrategy} from '@/lib/backtest-data';
import {FORWARD_HEADERS, riskProfile, statistics, tradeDeltas, validateForward, type ForwardTrade, type SimulationConfig, type SimulationResult} from '@/lib/research-math';
import {Button} from './button';
import {dollars, ResearchChart, type ResearchPoint} from './research-chart';

const strategies = BACKTESTS.filter(s => s.id !== 'skoolrun');
type Basis = 'net' | 'gross';
const viewDescriptions = {Historical:'Inspect the full trade record and its drawdowns.', 'Monte Carlo':'Test how trade order and added costs change outcomes.', 'Forward log':'Inspect a prospective paper log in this browser.', Sources:'Read the assumptions and download the complete record.'};
function saveFile(name: string, text: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], {type})), a = document.createElement('a');
  a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Metric({label, value}: {label: string; value: string}) { return <div><span>{label}</span><strong>{value}</strong></div>; }

function Historical({strategy, basis}: {strategy: BacktestStrategy; basis: Basis}) {
  const [drawdown, setDrawdown] = useState(false), view = strategy[basis];
  const risk = useMemo(() => riskProfile(view.equity), [view]);
  const points = useMemo(() => {
    let peak = 0;
    return [{value:0, label:'Origin · before trade 1'}, ...view.equity.map(([date, pnl], i) => {
      peak = Math.max(peak, pnl);
      return {value: drawdown ? pnl - peak : pnl, label:`Trade ${i + 1} · ${date}`};
    })];
  }, [view, drawdown]);
  return <>

    <div className="research-chart-controls" role="group" aria-label="Historical chart view"><Button aria-pressed={!drawdown} onClick={() => setDrawdown(false)}>Equity</Button><Button aria-pressed={drawdown} onClick={() => setDrawdown(true)}>Drawdown</Button><span>{view.equity[0][0]} to {view.equity.at(-1)![0]}</span></div>
    <ResearchChart key={`${strategy.id}-${basis}-${drawdown}`} points={points} title={drawdown ? 'Drawdown from the closed-trade peak' : 'Cumulative trade P&L'}/>
    <div className="research-metrics research-metrics-historical"><Metric label={basis === 'net' ? 'P&L after commissions' : 'P&L before commissions'} value={dollars(view.netProfit)}/><Metric label="Max. closed-trade drawdown" value={dollars(-view.maxDrawdown)}/><Metric label="Profit factor" value={view.profitFactor.toFixed(2)}/><Metric label="Closed trades" value={strategy.trades.toLocaleString('en-US')}/></div>
    <dl className="research-secondary"><div><dt>Win rate</dt><dd>{view.winRate.toFixed(2)}%</dd></div><div><dt>Average trade</dt><dd>{dollars(view.avgTrade)}</dd></div><div><dt>Commissions deducted</dt><dd>{dollars(view.commission)}</dd></div></dl>
    <p className="research-note">Hypothetical historical results. Dollar P&L is not a percentage return. Sizing, slippage and intratrade drawdown are not provided.</p>
    <details className="research-risk-profile"><summary>Risk profile & annual breakdown</summary><dl className="research-secondary"><div><dt>Longest losing streak</dt><dd>{risk.longestLosingStreak} trades</dd></div><div><dt>Worst closed trade</dt><dd>{dollars(risk.worstTrade)}</dd></div><div><dt>Top 10 wins / total P&L</dt><dd>{risk.top10Share === null ? 'Not meaningful' : `${risk.top10Share.toFixed(1)}%`}</dd></div></dl><p className="research-note">Concentration shows how much of the total P&L comes from the ten largest winning trades. It can exceed 100% when other trades offset those gains. A breakeven trade ends a losing streak.</p><table><caption>Annual closed-trade P&L · {basis === 'net' ? 'after' : 'before'} commissions</caption><thead><tr><th scope="col">Year</th><th scope="col">P&L (USD)</th><th scope="col">Trades</th></tr></thead><tbody>{risk.years.map(row => <tr key={row.year}><th scope="row">{row.year}</th><td>{dollars(row.pnl)}</td><td>{row.trades}</td></tr>)}</tbody><tfoot><tr><th scope="row">Total</th><td>{dollars(view.netProfit)}</td><td>{strategy.trades}</td></tr></tfoot></table><p className="research-note">Only supplied trades are included. First and last years may be partial. Years are grouped by the source exit dates; these are dollar amounts, not annual returns.</p></details>
  </>;
}

function MonteCarlo({strategy, basis}: {strategy: BacktestStrategy; basis: Basis}) {
  const [horizon, setHorizon] = useState(100), [block, setBlock] = useState(5), [extraCost, setExtraCost] = useState(0), [seed, setSeed] = useState('42026');
  const [result, setResult] = useState<SimulationResult | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const worker = useRef<Worker | null>(null);
  const seedErrorId = useId();
  const invalidSeed = !/^\d+$/.test(seed) || !Number.isInteger(Number(seed)) || Number(seed) > 4294967295;
  useEffect(() => () => worker.current?.terminate(), []);
  function invalidate() {worker.current?.terminate(); worker.current = null; setBusy(false); setResult(null); setError('');}
  function run() {
    invalidate();
    const config: SimulationConfig = {horizon, block, extraCost, seed:Number(seed), runs:1000};
    if (!/^\d+$/.test(seed) || !Number.isInteger(config.seed) || config.seed < 0 || config.seed > 4294967295) {setError('Use a whole-number seed between 0 and 4,294,967,295.'); return;}
    setBusy(true);
    try {
      const current = new Worker(new URL('../../lib/research-worker.ts', import.meta.url)); worker.current = current;
      current.onmessage = event => {if (worker.current !== current) return; setBusy(false); setResult(event.data.result || null); setError(event.data.error || ''); current.terminate(); worker.current = null;};
      current.onerror = () => {setBusy(false); setError('The simulation could not run. Please try again.'); current.terminate(); worker.current = null;};
      current.postMessage({trades:tradeDeltas(strategy[basis].equity), config});
    } catch {setBusy(false); setError('Your browser could not start the simulation worker.');}
  }
  const points: ResearchPoint[] = result?.bands.map(b => ({value:b.median, low:b.low, high:b.high, label:`Simulated trade ${b.step} · median`})) || [];
  return <div className="research-simulation">
    <p className="research-intro">Same historical trades. Different sequences.<br/><span>Explore how ordering and added costs change the range of outcomes.</span></p>
    <div className="research-controls simulation-controls">
      <label>Trades per path<select value={horizon} onChange={e => {invalidate(); setHorizon(Number(e.target.value));}}>{[100, 250, 500].map(n => <option key={n} value={n}>{n} trades</option>)}</select></label>
      <label>Resampling<select value={block} onChange={e => {invalidate(); setBlock(Number(e.target.value));}}><option value="5">Blocks averaging 5 trades</option><option value="10">Blocks averaging 10 trades</option><option value="1">Independent trades</option></select></label>
      <label>Extra cost / trade<select value={extraCost} onChange={e => {invalidate(); setExtraCost(Number(e.target.value));}}>{[0, 2, 5, 10].map(n => <option key={n} value={n}>${n.toFixed(2)}</option>)}</select></label>
      <label>Reproducible seed<input aria-label="Simulation seed" aria-invalid={error && invalidSeed ? true : undefined} aria-describedby={error && invalidSeed ? seedErrorId : undefined} inputMode="numeric" value={seed} maxLength={10} onChange={e => {invalidate(); setSeed(e.target.value);}}/></label>
    </div>
    <div className="research-run"><Button onClick={run} disabled={busy}><Play size={14}/>{busy ? 'Running 1,000 paths…' : 'Run 1,000 paths'}</Button><span>From {basis === 'net' ? 'after-commission' : 'before-commission'} trade P&L</span></div>
    {error && <p id={seedErrorId} role="alert" className="research-error">{error}</p>}
    <p className="sr-only" role="status">{busy ? 'Calculating 1,000 paths.' : result ? '1,000 paths complete. The chart, outcome range and export are ready.' : ''}</p>
    {result ? <>
      <ResearchChart points={points} band title="Resampled P&L range"/>
      <div className="research-legend"><span><i/>Median</span><span><i/>P5 to P95, at each trade</span></div>
      <div className="research-metrics"><Metric label="Median ending P&L" value={dollars(result.bands.at(-1)!.median)}/><Metric label="P5 / P95 ending P&L" value={`${dollars(result.bands.at(-1)!.low)} / ${dollars(result.bands.at(-1)!.high)}`}/><Metric label="Paths ending below zero" value={`${result.lossShare.toFixed(1)}%`}/><Metric label="95th-percentile max. drawdown" value={dollars(result.drawdown95)}/></div>
      <Button className="research-export" onClick={() => saveFile(`tradex-${strategy.id}-${basis}-monte-carlo.json`, JSON.stringify({method:'Stationary circular block bootstrap of closed-trade dollar P&L; linear interpolated percentiles',manifest:researchManifest,strategy:strategy.id,basis,limitations:'Conditional resampling experiment, not forward testing or a forecast. No compounding, capital, margin, firm rules or intratrade risk model.',...result}, null, 2))}><Download size={14}/>Export run + all 1,000 endpoints</Button>
    </> : !busy && <div className="research-empty"><FlaskConical size={26}/><strong>Stress-test the sequence.</strong><p>Choose a horizon and cost assumption, then run. No result is preselected.</p></div>}
    <p className="research-note">A resampling experiment, not a forecast or forward test. Blocks preserve some local order; they do not model future market regimes. The band is pointwise, not a 90% confidence guarantee. No capital, margin, prop-firm rules or compounding are modeled.</p>
  </div>;
}

function ForwardLog({strategy}: {strategy: BacktestStrategy}) {
  const [version, setVersion] = useState(''), [trades, setTrades] = useState<ForwardTrade[]>([]), [error, setError] = useState(''), [filename, setFilename] = useState(''), [attested, setAttested] = useState(false);
  const cutoff = strategy.net.equity.at(-1)![0], fileInput = useRef<HTMLInputElement>(null);
  const deltas = trades.map(t => (Math.round(t.pnl_usd * 100) - Math.round(t.commission_usd * 100)) / 100), stats = statistics(deltas);
  let total = 0;
  const points = [{value:0, label:'Paper log origin'}, ...trades.map((trade, i) => {total = Math.round((total + deltas[i]) * 100) / 100; return {value:total,label:`${i + 1} · ${trade.exit_time}`};})];
  function clear() {setTrades([]); setError(''); setFilename(''); if (fileInput.current) fileInput.current.value = '';}
  async function importFile(file?: File) {
    clear(); if (!file) return;
    if (file.size > 1048576) {setError('Use a CSV file no larger than 1 MB.'); return;}
    try {
      const parsed = Papa.parse<Record<string, string>>(await file.text(), {header:true, skipEmptyLines:'greedy', transformHeader:h => h.trim()});
      if (parsed.errors.length) throw new Error(`CSV format error: ${parsed.errors[0].message}`);
      if (!FORWARD_HEADERS.every(h => parsed.meta.fields?.includes(h)) || parsed.meta.fields?.length !== FORWARD_HEADERS.length) throw new Error(`Use exactly these columns: ${FORWARD_HEADERS.join(', ')}.`);
      setTrades(validateForward(parsed.data, cutoff, version)); setFilename(file.name);
    } catch (err) {setError(err instanceof Error ? err.message : 'Unable to read this file.');}
  }
  return <div className="research-forward">
    <div className="research-empty"><Upload size={25}/><strong>No forward record published.</strong><p>Forward testing starts with frozen rules and new paper trades recorded as they happen. Historical resampling does not qualify.</p></div>
    <p className="research-note">Inspect your own paper log locally. Use trades after {cutoff}, the end of this historical series. Files stay in this browser view and are cleared when you leave it.</p>
    <label className="research-version">Frozen strategy version<input value={version} maxLength={100} placeholder="Your recorded version ID" onChange={e => {clear(); setVersion(e.target.value);}}/></label>
    <label className="research-attestation"><input type="checkbox" checked={attested} onChange={e => {clear(); setAttested(e.target.checked);}}/><span>These are paper trades recorded prospectively using this frozen strategy version.</span></label>
    <input ref={fileInput} className="sr-only" type="file" accept=".csv,text/csv" aria-label="Import forward paper log" disabled={!version.trim() || !attested} onChange={e => importFile(e.target.files?.[0])}/>
    <div className="research-downloads"><Button disabled={!version.trim() || !attested} onClick={() => fileInput.current?.click()}><Upload size={14}/>Import paper log</Button><Button onClick={() => saveFile('tradex-forward-template.csv', FORWARD_HEADERS.join(',') + '\n', 'text/csv')}><Download size={14}/>CSV template</Button></div>
    <p className="research-note">exit_time: ISO timestamp with timezone. pnl_usd: realized P&L before fees. commission_usd: nonnegative fees deducted here. strategy_version: exact frozen ID. USD only; one row per closed trade, sorted by exit time.</p>
    {error && <p className="research-error" role="alert">{error}</p>}
    {trades.length > 0 && <div className="research-imported"><p role="status">{filename} · {trades.length} paper trades<br/><strong>User-supplied log. Not independently verified.</strong></p><ResearchChart key={filename + trades.length} points={points} title="Imported paper-trade P&L"/><div className="research-metrics"><Metric label="After-fee paper P&L" value={dollars(stats.total)}/><Metric label="Closed-trade drawdown" value={dollars(-stats.drawdown)}/><Metric label="Win rate" value={`${stats.winRate.toFixed(2)}%`}/><Metric label="Profit factor" value={stats.profitFactor === null ? 'No losing trades' : stats.profitFactor.toFixed(2)}/></div><Button onClick={clear}>Clear local log</Button></div>}
  </div>;
}

function Sources({strategy, basis}: {strategy: BacktestStrategy; basis: Basis}) {
  const view = strategy[basis];
  return <div className="research-sources">
    <h4>The complete record, with its limits.</h4>
    <p>The supplied metadata identifies NinjaTrader backtests. All eight net and gross curves preserve every supplied observation. Counts, ending P&L, closed-trade drawdown, win rate, average trade and profit factor reconcile to source summaries. Net and gross commission totals reconcile.</p>
    <p>This is an internal consistency check, not independent verification against original platform exports. The exact mapping of these research versions to the installed Founder Pro versions is unconfirmed.</p>
    <dl><div><dt>Current series</dt><dd>{strategy.name} · {strategy.instrument}</dd></div><div><dt>Source-reported Sharpe</dt><dd>{view.sharpe.toFixed(2)}</dd></div><div><dt>Source-reported profit / month</dt><dd>{dollars(view.profitPerMonth)}</dd></div></dl>
    <p>Sharpe and monthly profit are retained as source-reported metadata. Their calculation conventions are not supplied and have not been independently reproduced. No initial capital, contract sizing, slippage or fill settings are supplied. Dollar P&L is not an account return.</p>
    <p>Drawdown starts at zero and uses cumulative closed trades. Intratrade drawdown can be larger. Strategies have different test windows and are not a combined portfolio. Hypothetical tests use hindsight and cannot fully reflect execution or financial risk.</p>
    <div className="research-downloads"><a href="/data/backtests.json" download><Download size={14}/>All summaries + full curves</a><a href="/data/backtest-observations.csv" download><Download size={14}/>All trade observations CSV</a><a href="/data/backtest-provenance.json" download><Download size={14}/>Validation + file hashes</a><a href="/data/research-methodology.md" download><Download size={14}/>Simulation methodology</a></div>
    <p className="research-note">Past performance does not guarantee future results, funded status or payouts. Skool Run is excluded from this ORB/PIVOTS presentation.</p>
  </div>;
}

export default function ResearchWorkspace() {
  const [view, setView] = useState<ResearchView>(defaultResearchView), [shareNotice, setShareNotice] = useState('');
  const shareTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const {selected, basis, mode} = view;
  useEffect(() => {
    const sync = () => {setView(readResearchView(window.location.search)); setShareNotice('');};
    sync(); window.addEventListener('popstate', sync);
    return () => {window.removeEventListener('popstate', sync); if (shareTimer.current) clearTimeout(shareTimer.current);};
  }, []);
  function change(patch: Partial<ResearchView>) {
    const next = {...view, ...patch};
    if (next.selected === selected && next.basis === basis && next.mode === mode) return;
    setView(next); setShareNotice('');
    window.history.pushState(window.history.state, '', researchViewUrl(window.location.href, next));
  }
  async function copyView() {
    if (shareTimer.current) clearTimeout(shareTimer.current);
    try {await navigator.clipboard.writeText(researchViewUrl(window.location.href, view, true)); setShareNotice('Link copied. Includes series, commission basis and view only.');}
    catch {setShareNotice('Clipboard unavailable. Copy this page’s address to share the selected view.');}
    shareTimer.current = setTimeout(() => setShareNotice(''), 7000);
  }
  const strategy = strategies.find(s => s.id === selected)!;
  return <section className="research-workspace" aria-label="TradeXLabs research laboratory">
    <div className="research-mode-tabs" role="group" aria-label="Research view">{researchModes.map(item => <Button key={item} aria-pressed={mode === item} onClick={() => change({mode:item})}>{item}</Button>)}</div>
    <div className="research-view-tools"><p>{viewDescriptions[mode]}</p><Button onClick={copyView} title="Copy series, commission basis and view. Simulation results and local files are not included."><Link2 size={14}/>Copy view link</Button></div><p className="research-share-notice" role="status">{shareNotice}</p>
    <div className="research-controls"><label>Research series<select aria-label="Research series" value={selected} onChange={e => change({selected:e.target.value})}>{strategies.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>{mode !== 'Forward log' && <label>Commission basis<select aria-label="Commission basis" value={basis} onChange={e => change({basis:e.target.value as Basis})}><option value="net">With commissions</option><option value="gross">Before commissions</option></select></label>}</div>
    <p className="research-context">{strategy.instrument} · {strategy.engine}<span>{mode === 'Forward log' ? 'PAPER LOG INSPECTOR' : mode === 'Monte Carlo' ? 'HYPOTHETICAL RESAMPLING' : 'HYPOTHETICAL BACKTEST'}</span></p>
    {mode === 'Historical' ? <Historical strategy={strategy} basis={basis}/> : mode === 'Monte Carlo' ? <MonteCarlo key={`${selected}-${basis}`} strategy={strategy} basis={basis}/> : mode === 'Forward log' ? <ForwardLog key={selected} strategy={strategy}/> : <Sources strategy={strategy} basis={basis}/>}
    <div className="research-next"><div><p>YOUR NEXT STEP</p><strong>Bring your plan to the team.</strong><ol aria-label="Application steps"><li>Answer 8 questions</li><li>Review your application</li><li>Choose whether to send it</li></ol></div><a href="#founder-seat">Assess automation fit <ArrowUpRight size={16}/></a></div>
  </section>;
}
