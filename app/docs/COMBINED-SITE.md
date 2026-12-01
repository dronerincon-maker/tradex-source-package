# Founder Pro and member portal

Canonical combined source: TradeXLabs/site. Vercel project: tradexlabs-founder-pro.

- `/`: existing Founder Pro marketing site, plus the shared Alex / Prop Oracle dock.
- `/app`: member workspace imported from /Users/chase/tradex-workspace.
- `/app?view=prop-oracle`: Oracle workspace; `/app?assistant=alex` opens the shared dock.
- `/api/voice/session`: private WebRTC tokens for voice and signed WebSocket URLs for text, scoped to the allowlisted Alex or Oracle role.
- `/api/elevenlabs/session`: private signed WebSocket URL for the existing detailed Alex assessment.
- `/api/oracle/*`, `/api/workspace/*`, `/sign-in`: existing portal routes.

The two route groups have separate root layouts to prevent marketing CSS and portal themes from affecting one another. Navigation between them is a full page load. Public assets have no path collisions; member UI components live in components/workspace-ui to preserve the marketing components.

ElevenLabs key stays in ignored .env.local and Vercel server environment variables. ELEVENLABS_AGENT_ID / ELEVENLABS_ALEX_AGENT_ID selects Alex; ELEVENLABS_ORACLE_AGENT_ID selects Oracle. See docs/workspace-elevenlabs/oracle-identity.json.

Oracle source retrieval still requires Clerk, Supabase, model-provider configuration and an approved corpus. Until then the portal is DEMO / PREVIEW and the voice explicitly abstains from unsupported factual answers. This integration does not imply live firm-rule retrieval or broker connectivity.

Validate with npm run typecheck, npm test, npm run test:workspace, npm run test:research, npm run build.
