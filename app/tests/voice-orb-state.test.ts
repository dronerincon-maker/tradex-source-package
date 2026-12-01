import { describe, expect, it } from 'vitest';
import { orbAgentState, voiceOrbState } from '../lib/voice/orb-state';

describe('voice orb state reflects the actual session', () => {
  it('does not advertise a microphone in text-only or muted sessions', () => {
    expect(voiceOrbState('listening', true)).toBe('idle');
    expect(voiceOrbState('listening', false, true)).toBe('idle');
    expect(voiceOrbState('speaking', true)).toBe('idle');
    expect(voiceOrbState('speaking', false, true)).toBe('speaking');
  });

  it('shows pending text replies without implying audio capture', () => {
    expect(voiceOrbState('listening', true, true, true)).toBe('thinking');
    expect(orbAgentState(voiceOrbState('listening', true, true, true))).toBe('thinking');
  });

  it('never lets a stale pending reply override a disconnected session', () => {
    expect(voiceOrbState('error', false, false, true)).toBe('error');
    expect(voiceOrbState('ended', false, false, true)).toBe('idle');
    expect(voiceOrbState('idle', false, false, true)).toBe('idle');
    expect(voiceOrbState('permission', false, false, true)).toBe('connecting');
  });

  it('translates connected audio states for the official component', () => {
    expect(orbAgentState(voiceOrbState('speaking'))).toBe('talking');
    expect(orbAgentState(voiceOrbState('listening'))).toBe('listening');
    expect(orbAgentState(voiceOrbState('connecting'))).toBe('thinking');
    expect(orbAgentState(voiceOrbState('error'))).toBeNull();
  });
});
