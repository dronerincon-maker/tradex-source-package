# Horizontal chapters

The supplied horizontal-scroll skill is adapted to the funnel's existing GSAP and single Lenis clock. No dependencies were added. Existing workstation assets are served through next/image.

## Placement

- Engines + infrastructure: managed Windows server, ORB, PIVOTS. Both rule-sheet dialogs remain accessible.
- Community: Discord, then the two existing sourced Whop product ratings.
- Founder terms: the founder commitments, then the operator's responsibility.

Pricing, research, the fit assessment, hero sequence, globe and testimonial columns retain their existing interactions. Research remains a single desktop workspace. Existing section anchors continue to work; each new chapter has a Continue link.

## Geometry and accessibility

`components/ui/horizontal-scroll.tsx` measures `track.scrollWidth - viewport.clientWidth`, clamps travel to zero, and assigns viewport height plus travel to the section. A native sticky viewport clips a nonshrinking flex track. ScrollTrigger maps top/top to bottom/bottom with a linear translation and light scrub smoothing. Heading and image drift are relative to each panel's own position.

The component scopes all DOM queries, handles resize and font completion, and removes its trigger, transforms, observers and listeners on cleanup. It handles empty and single-panel data without artificial scroll distance. The shared page clock receives chapter navigation through a cancelable `tradex:scroll-to` event; no second Lenis instance is created. Keyboard focus reveals an offscreen panel immediately and preserves its interactive control.

Below 1000px width, below 700px height, or with reduced motion, all chapters are stacked in normal flow with no transform, pinning or synthetic height. These content-heavy panels use the static layout on mobile so text, images and actions remain reachable.

## Verification

Production build and TypeScript pass, including the existing source reconciliation, numerical simulation and research-view tests. Browser checks at 1440x900 dark and light covered all three instances, wheel-driven travel, direct chapter jumps, reverse scrolling, final-panel alignment, section release, and keyboard focus from ORB to PIVOTS. The ORB rule sheet opened and restored focus on close. At 390x844 all seven panels stack, all three workstation assets load, the page has no horizontal overflow, and there is exactly one #backtests anchor. Compact desktop checks covered 1024x768. Reduced-motion CSS and matchMedia cleanup were inspected; the browser tool does not expose reduced-motion emulation, so an OS preference toggle was not tested.

Visual inspiration: the supplied panel demo by Matt Perry, https://twitter.com/mattgperry. The implementation and content are adapted for TradeXLabs, using existing TradeXLabs assets rather than the demo's sample imagery.

## Changed files

- `components/ui/horizontal-scroll.tsx`: reusable measured scroll chapters.
- `app/horizontal-chapters.tsx`: engines and founder commitments.
- `app/app-experience.tsx`: community chapter integration.
- `app/page.tsx`: placement and the FAQ continuation anchor.
- `app/product-previews.tsx`: shared rule-sheet export; obsolete engine-card rendering removed.
- `app/horizontal-scroll.css`: responsive chapter styling and motion fallbacks.
- `app/layout.tsx`: stylesheet registration.
- `components/ui/parallax.tsx`: chapter jumps through the existing Lenis clock.
- `QA.md` and this document: verification and implementation notes.

Additional compact-viewport check: at 1024x700, every panel's copy and visual ends above the chapter controls. No horizontal document overflow or new runtime errors were observed.
