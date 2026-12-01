'use client';

import dynamic from 'next/dynamic';
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import './gradient-orb.css';

export type GradientOrbConfig = {
  background?: string;
  hue?: number;
  rotationSpeed?: number;
  noiseScale?: number;
  innerRadius?: number;
};

export type GradientOrbProps = {
  config?: GradientOrbConfig;
  className?: string;
  active?: boolean;
  getLevel?: () => number;
};

const GradientOrbCanvas = dynamic(() => import('./gradient-orb-canvas'), { ssr: false });

// A graphics failure must never take down Alex's conversation or assessment.
class OrbBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export function GradientOrb({ config, className, active = false, getLevel }: GradientOrbProps) {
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
  return (
    <div ref={root} className={cn('gradient-orb', className)} aria-hidden="true"
      data-ready={ready && !failed} data-motion={reduced ? 'reduced' : running ? 'running' : 'paused'}
      style={{ background: config?.background ?? 'transparent' }}>
      <span className="gradient-orb-fallback" />
      {loaded && !failed && <OrbBoundary onFailure={onFailure}>
        <GradientOrbCanvas config={config} active={active} getLevel={getLevel}
          running={running} reduced={reduced} onReady={onReady} onFailure={onFailure} />
      </OrbBoundary>}
    </div>
  );
}

export default GradientOrb;
