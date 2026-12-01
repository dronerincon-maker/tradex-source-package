# Operator Sequence integration

Updated September 8, 2026.

## Source and scope

User-supplied source: `/Users/chase/Downloads/TradeXLabs-Operator-Sequence.html`.
SHA-256: `dab805dbf0ab54b10919e371c74500bcaa1dfa06fa7d0f3973df9e7aec8c9226`.

Section `#approach` now opens with a native React adaptation of the supplied sequence. It retains the original sticky layout, 480svh travel, 96 SVG frames, .22 frame interpolation, four-stage timing, typography, palette, progress controls and responsive rules. The supplied dark artifact stays dark inside either site theme.

The native adaptation avoids a second scrolling document. Its workflow links use the existing Lenis navigation event, and the site's floating navigation hides while the sequence occupies the viewport. The source layout and vector geometry were compared programmatically, not through a browser rendering of the local source HTML.

## Content adaptation

- Four cards retain Validate, Protect, Execute and Refine and their original headlines.
- Copy explains ORB/PIVOTS, four algorithms, managed Windows infrastructure, firm-rule configuration and operator responsibility. Prop Oracle remains explicitly in build and information only.
- Original EUR/USD labels become an illustrative MNQ demo. The synthetic terminal drawing is not presented as real backtest or live performance.
- The original header button treatment now links to the existing application at `#founder-seat`.
- The existing explainer, three useful inclusions, pricing, founder terms and application CTA sit below the sequence. System Status is retained in an expandable preview with its illustrative-data explanation.

## Implementation

- `components/ui/operator-sequence.tsx`
- `app/operator-sequence.css`
- `public/assets/operator-sequence/frame-000.svg`
- `public/assets/operator-sequence/frames.json`
- Integration in `components/ui/founder-capabilities.tsx`, `app/layout.tsx`, and `app/scroll-navigation.tsx`.

Frames load only near the section. The first frame remains if the frame request fails. Reduced motion and short screens use the source's static layout with all cards readable. Effect cleanup cancels pending frames, listeners, observers and fetch. Expansion of retained details refreshes downstream ScrollTrigger positions. No dependencies added.

## Validation

- All 96 frames match source vector geometry and order after ignoring text-node content; all contain MNQ demo labels.
- Browser checks at 1440x900, 942x734, 390x844 and 942x620. No page-width overflow. All four stages traversed at 942x734; workflow links reach 0%, 26% and 100%. Mobile layout and scroll transition checked. Short-screen light-theme check displays all cards and preserves artifact colors.
- Header CTA reaches the application. No application submitted. Retained status details, incident history and video dialog open and close.
- No new browser errors observed during the local verification window.
- `npm run build` passes, including TypeScript and the existing eight-series research validation, simulation arithmetic, annual reconciliation and 32 research-view URL combinations.

Existing research records, calculation code, application submission behavior and pricing are unchanged.
