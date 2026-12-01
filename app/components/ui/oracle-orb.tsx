"use client";

import { AgentOrb } from './agent-orb';
import { voiceOrbState, type VoiceOrbState } from '@/lib/voice/orb-state';
export const oracleOrbState = voiceOrbState;

type OracleOrbProps = {
  theme?: 'light' | 'dark'; state?: VoiceOrbState; className?: string; size?: number;
  getInputVolume?: () => number; getOutputVolume?: () => number;
};
export function OracleOrb({ theme = 'dark', state = 'idle', size = 240, ...props }: OracleOrbProps) {
  return <AgentOrb {...props} agent="oracle" theme={theme} state={state} size={size}/>;
}
