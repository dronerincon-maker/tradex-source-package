# Prop Oracle orb

Adapted from the supplied LiveOrb React component on 2026-09-28.

The project already has React, TypeScript, Tailwind 4 and shadcn aliases. Shared components belong in `components/ui`; Tailwind's entry is `app/tailwind.css`. No new dependencies or setup commands are needed.

```tsx
import { OracleOrb } from '@/components/ui/oracle-orb'

<OracleOrb size={240} theme="dark" state="idle" />
```

Use `state="thinking"` while retrieving evidence. Voice surfaces map their actual connection state with `oracleOrbState` and supply the existing session's `getLevel` callback. The component never requests microphone access. The visual is decorative by default; supply `label` only when there is no adjacent assistant label.

`live-orb.tsx` retains the supplied white, black, custom and WebGL presets, pointer-following eyes and blink. The Oracle preset adds a violet/cyan mineral surface, pearl eyes and subtle volume response. Component styles are in `components/ui/live-orb.css`. The workspace and shared voice dock import the Oracle wrapper; Alex keeps its existing orb.

Rendering stops offscreen or in a hidden tab. Reduced motion produces a static frame and ignores pointer/audio motion. WebGL failure or context loss shows a CSS face; context restoration rebuilds the renderer. Shader, buffer, observer and event resources are released on unmount.

Validation: TypeScript and 139 Vitest checks pass, including six orb lifecycle tests. Browser checks confirmed WebGL rendering in the workspace and 72px dock, light/dark themes, a 390px mobile viewport without horizontal overflow, and the 120px mobile orb after an actual public-source reply. Actual microphone/audio conversation quality was not tested in this visual update.
