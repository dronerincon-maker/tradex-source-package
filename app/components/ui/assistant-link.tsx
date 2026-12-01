'use client';

import type {ReactNode} from 'react';
import {AudioLines, ArrowUpRight} from 'lucide-react';

/** Opens the shared ElevenLabs dock. Microphone access still requires Start voice. */
export function AssistantLink({surface = 'fit-assessment', children, className = ''}: {
  surface?: 'fit-assessment' | 'founder-pro' | 'pricing' | 'prop-oracle' | 'firm-rules' | 'evidence-bench';
  children: ReactNode;
  className?: string;
}) {
  return <button type="button" className={`text-link assistant-link ${className}`}
    data-assistant-surface={surface}
    onClick={() => window.dispatchEvent(new CustomEvent('tradex-open-assistant', {detail: {surface}}))}>
    <AudioLines size={15} aria-hidden="true"/>{children}<ArrowUpRight size={14} aria-hidden="true"/>
  </button>;
}
