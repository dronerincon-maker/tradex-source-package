import {simulate, type SimulationConfig} from './research-math';
self.onmessage = (event: MessageEvent<{trades: number[]; config: SimulationConfig}>) => {
  try { self.postMessage({result: simulate(event.data.trades, event.data.config)}); }
  catch (error) { self.postMessage({error: error instanceof Error ? error.message : 'Simulation failed.'}); }
};
