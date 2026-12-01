# Founder Pro: human-variable paid-traffic variant

Status: local review draft. No deployment, ad upload, or spend.

Route: `/founder-pro/human-variable`

## Direction and scope

Extends `marketing/ad-program/2026-09-28-scroll-stoppers-v4` in the existing Founder Pro `site/` app. Separate `(paid)` root layout prevents inherited homepage scarcity metadata, offer panels, and assistant copy from appearing in this variant. The existing homepage is unchanged.

The design follows the campaign's ivory paper, dark ink, and magenta fingerprint. Tokens: paper `#f3efe5`, ink `#181917`, magenta `#af0757`, muted `#64635d`, line `#d4d0c6`, white `#fffdf7`. Existing local Geist in heavy display and regular body weights pairs with Geist Mono for utility text. The original fingerprint artwork is the signature, shown intact rather than reconstructed or presented as data.

Flow: human-variable hook → ORB/PIVOTS and operating responsibility → sourced offer scope → fit context → fit assessment. The assessment is the final substantive section. The footer contains only legal navigation and risk disclosure.

## Claim ledger

| Copy | Source | Limit |
| --- | --- | --- |
| Every trade has a human variable. A strategy is only part of the system. | v4 copy-deck and creative brief | Conceptual campaign thesis, not a measured outcome |
| ORB + PIVOTS. Setup support. | v4 copy-deck; September 28 ICP revision; existing Founder Pro offer/page | Stated inclusion, not independent evidence of delivery or results |
| Operator retains monitoring and risk responsibility | v4 creative brief; vault Positioning & Thesis and Compliance Rails | No automated discipline or emotional-control promise |
| Annual software commitment | `site/lib/voice-content.ts`; September 28 ICP brief | No pricing, discounts, capacity, or upgrade entitlement added |
| Assess firm, platform, account, setup and permissions individually | existing intake; ICP brief | Firm options are visitor context, not compatibility determinations |

Public campaign artwork is copied byte-for-byte to `/campaigns/human-variable/01-human-variable.png`. The page's source disclosure links to this artwork. Internal notes and customer information are not published.

`site/docs/proof-sources-20260929.md` explicitly says existing certificates and screenshots are not independently authenticated or verified Founder Pro results. They are excluded here. No trading performance, social proof totals, simulated charts, or member outcomes are used. Verified file provenance is not treated as verified trading performance.

## Assessment behavior

Reuses the existing eight intake topics and options from `lib/voice-content.ts`. A deterministic written component keeps this variant within its scoped claims. No voice/LLM call or lead submission runs from this component. Answers are held only in React memory, with no persistence or tracking added.

Visitors choose suggested answers or write their own, can go back, then review and edit every answer. Name, email and explicit draft consent are required to open a mailto draft. Whitespace-only review answers are blocked. Copy and a visible selectable draft provide alternatives. The recipient is the existing `ai@tradexlabs.io`. Neither action sends an email, books a call, accepts an applicant, or takes payment. The fixed campaign label is included in the draft; arbitrary URL parameters and user identifiers are not collected.

## Validation

- Production build and research prebuild checks passed, including all eight research series.
- TypeScript passed after build. The first standalone run overlapped Next's generated-type cleanup and reported missing `.next/types` files; sequential rerun passed.
- Browser: desktop at 1057px, mobile at 390px and 320px had no horizontal overflow; images loaded; all conversion links target `#fit-assessment`.
- Completed all eight questions using DEMO answers, edited an answer at review, verified native name/email/consent validation, inspected the generated draft and successful copy feedback. No email sent or mail client opened with a valid application.
- Browser console had no errors. Reduced-motion CSS disables smooth scrolling and transitions. Native labels, keyboard focus outlines and question focus management are included.

Review locally with `npm run build`, then `npm run start -- --hostname 127.0.0.1` from `site/`; open `/founder-pro/human-variable` on the displayed port. Do not treat this document as publication or spending authorization.
