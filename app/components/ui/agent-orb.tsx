'use client';

import dynamic from 'next/dynamic';
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import './agent-orb.css';
import { orbAgentState, type VoiceOrbState } from '@/lib/voice/orb-state';
import type { CSSProperties } from 'react';

type AgentOrbProps = {
  agent?: 'alex' | 'oracle';
  state?: VoiceOrbState;
  className?: string;
  size?: number;
  theme?: 'light' | 'dark';
  getInputVolume?: () => number;
  getOutputVolume?: () => number;
};

const Orb = dynamic(() => import('./orb').then(module => module.Orb), { ssr: false });
const ALEX_COLORS: [string, string] = ['#CADCFC', '#709CCB'];
const ORACLE_COLORS: [string, string] = ['#A894EA', '#59CDC3'];
const ORACLE_LIGHT: [string, string] = ['#8C68DA', '#2D92AA'];

// A graphics failure must never take down Alex's conversation or assessment.
class OrbBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export function AgentOrb({ agent = 'alex', state = 'idle', className, size, theme = 'dark', getInputVolume, getOutputVolume }: AgentOrbProps) {
  const root = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const onFailure = useCallback(() => { setFailed(true); setReady(false); }, []);

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => setReduced(preference.matches);
    const syncVisibility = () => setPageVisible(!document.hidden);
    syncPreference();
    syncVisibility();
    const preload = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setLoaded(true); preload.disconnect(); }
    }, { rootMargin: '240px' });
    const visibility = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    preload.observe(node);
    visibility.observe(node);
    preference.addEventListener('change', syncPreference);
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      preload.disconnect();
      visibility.disconnect();
      preference.removeEventListener('change', syncPreference);
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, []);

  const running = visible && pageVisible && !reduced;
  const colors = agent === 'alex' ? ALEX_COLORS : theme === 'light' ? ORACLE_LIGHT : ORACLE_COLORS;
  return (
    <div ref={root} className={cn('agent-orb', className)} aria-hidden="true"
      data-agent={agent} data-state={state} data-ready={ready && !failed} data-motion={reduced ? 'reduced' : running ? 'running' : 'paused'}
      style={{ '--agent-orb-size': size ? `${size}px` : undefined, '--agent-orb-color-1': colors[0], '--agent-orb-color-2': colors[1] } as CSSProperties}>
      <span className="agent-orb-fallback" />
      {loaded && !failed && <OrbBoundary onFailure={onFailure}>
        <Orb className="agent-orb-artwork" colors={colors} seed={agent === 'alex' ? 2401 : 8901}
          agentState={orbAgentState(state)} theme={theme}
          volumeMode={!reduced && (state === 'thinking' || state === 'connecting') ? 'auto' : 'manual'}
          getInputVolume={state === 'listening' && !reduced ? getInputVolume : undefined}
          getOutputVolume={state === 'speaking' && !reduced ? getOutputVolume : undefined}
          paused={!running} reducedMotion={reduced} onReady={onReady} onError={onFailure} />
      </OrbBoundary>}
    </div>
  );
}

export default AgentOrb;
