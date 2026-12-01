# Refero refinement, September 8, 2026

## Connection state
Refero 1.0.2 was installed from its official GitHub marketplace and verified enabled. The official MCP URL is https://api.refero.design/mcp. `codex mcp login refero` failed with: OAuth authorization endpoint origin does not match the authorization server origin without issuer-bound callbacks. No security check was disabled, no token was fabricated, and no paid subscription was purchased. Live catalog styles, screens and flows were not retrieved. Restart Codex to load the new plugin and use its normal connection UI; if this error persists, the OAuth configuration needs correction by the provider/client.

## Brief and reference lock
Refine the existing responsive TradeXLabs research artifact for prop futures operators. Goal: understand the evidence, then assess suitability. Keep the user's current full-data charts, managed desktop/phone composition, blue-to-violet logo palette within the artifact, existing type and animation, and neutral surrounding funnel. Direct build from the current product target, not a visual rebrand.

Primary target: current consolidated research artifact. Narrow secondary guidance: Refero's bundled references/craft-details.md (Navigation & State, async feedback, form validation) and references/copywriting.md (orientation + status + action; concrete next steps). These are craft references, not live Refero product screens. No new bitmap imagery is required.

| Decision | Reference | Role | Reason |
| --- | --- | --- | --- |
| URL retains selected research mode, strategy and commission basis | craft-details.md section 7 | Navigation state only | Reload, share and browser Back preserve context |
| Copy view link strips unrelated query parameters | Existing local-file privacy boundary | Public state only | Never share application answers or imported logs |
| One-sentence orientation beside a labeled share control | copywriting.md product UI copy | Product explanation | Explain what each mode does without an extra hero |
| Announce completed simulations and link seed errors to input | craft-details.md sections 2 and 6 | Status and form semantics | Make async and validation states legible to assistive technology |
| Show the three actual assessment steps beside the CTA | copywriting.md universal structure | Next action | Clarify the application path without promising acceptance or a booking |

Simulation results, settings and uploaded logs are intentionally not serialized in view links. Complete runs remain downloadable through the existing export. Full data, calculations, offer terms and unrelated newer edits are preserved.

## Final setup verification
The alternate dynamic-registration login was initially rejected by automatic approval review for lack of explicit account/client-creation authorization. The user then explicitly approved Refero OAuth setup. A permitted retry with `--oauth-client-registration dcr` still failed the same authorization-server origin check before any sign-in page was issued. No additional account approval is pending; live connection is blocked by the OAuth compatibility/configuration error. No security controls were bypassed.

Production deployment dpl_9Gx4wfdkzndnpfVUxeNWZNHfC9wU is READY. A production deep link restored Quant Pivots II, before commissions, Sources. New view controls were present and no new production JavaScript errors appeared during verification.
