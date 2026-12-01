export type VoiceOrbState = 'idle' | 'connecting' | 'listening' | 'thinking' | 'speaking' | 'error';

/** Keep a text conversation or muted microphone from appearing to listen. */
export function voiceOrbState(state: string, textSession = false, muted = false, awaitingReply = false): VoiceOrbState {
  if (state === 'permission' || state === 'connecting') return 'connecting';
  if (state === 'error') return 'error';
  if (state === 'ended' || state === 'idle') return 'idle';
  if (awaitingReply || state === 'thinking') return 'thinking';
  if (textSession) return 'idle';
  if (state === 'speaking') return 'speaking';
  if (!muted && state === 'listening') return 'listening';
  return 'idle';
}

export function orbAgentState(state: VoiceOrbState): null | 'thinking' | 'listening' | 'talking' {
  if (state === 'connecting' || state === 'thinking') return 'thinking';
  if (state === 'speaking') return 'talking';
  return state === 'listening' ? 'listening' : null;
}
