# TradeXLabs Midticket funnel

A self-contained Next.js / React recreation of the supplied image-tile scroll UX, adapted for TradeXLabs. Price confirmed by the user: **$399/month equivalent, billed annually at $4,788 USD**.

## Preview

```sh
npm install
npm run dev
```

Open http://localhost:3100. `npm run build` creates the production build; `npm start` serves it. This workspace reuses the installed dependencies from the existing TradeX project via a local symlink. A copied project can use `npm install` normally.

## Reference behavior

The introduction runs over eight viewport heights of scrolling, with a sticky stage:

- 0–30%: background and introduction fade, five large image tiles rise with staggered timing.
- 30–60%: tiles shrink into a centered row.
- 60–75%: tiles travel vertically then horizontally into inline headline positions.
- 75–100%: headline fragments reveal in a fixed shuffled order.

The five-background crossfade runs independently of scrolling. The first background also supports the generated motion film. Controls pause the film and slideshow. Unlike the original, positions are calculated from stable measurements, no DOM clones are appended, reverse scrolling is deterministic, and only the component's own animation is cleaned up. Resizing recomputes target positions. Reduced-motion users receive a static, readable introduction without the long scroll sequence.

## Offer configuration / launch handoff

Founder Pro is $399 per month equivalent, billed at $4,788 annually. The user confirmed a 15% pay-in-full discount only for crypto or an eligible non-chargeback method, giving an exact annual total of $4,069.80. There is no month-to-month plan. The founding cohort is capped at 50 seats, with a locked rate and no additional Institutional license cost when that tier opens. No live seat availability is claimed.

The inquiry form opens a prefilled email draft to ai@tradexlabs.io. It does not transmit email, take payment, or reserve a seat. The checkout destination will be provided later. Instagram is https://www.instagram.com/tradexlabs/. No X account has been supplied. Privacy and Terms link to the existing TradeXLabs pages.


The funnel is deployed at https://tradexlabs-founder-pro.vercel.app with search indexing disabled. The historical backtest explorer is included. Checkout and the hosted voice model remain unconnected.

## Assets

Five original 2K Higgsfield / GPT Image 2 stills and an 8-second Higgsfield / Seedance 2.0 hero video. Asset prompts, source URLs, and generation records are in `asset-manifest.json`. Full-resolution original PNGs and optimized JPEGs are in `public/assets/`. Fonts are bundled locally. AI-created visual studies are illustrative, not product screenshots or performance evidence.

## Validation

Production build and TypeScript checks; browser inspection of the tile transition, reverse navigation, 390px mobile layout, annual pricing, FAQ, membership dialog validation and Escape dismissal. See `QA.md` for final results.

## September 5 revision

The hero reads “The Future of Futures.” Its supporting line describes automated trading servers preloaded with four institutional-grade algorithms. The prior operating-standard slogan was removed from the app, metadata, footer, and scroll narrative.

Dark is the default theme: void #050608, plates #0B0D12, periwinkle #A9C4FF, Geist and Geist Mono, Michroma logo lockup, 3px plates, and hairline borders. Light uses #EEF0F5 and desk blue #2E6BFF. The theme button persists preference locally; `?theme=dark` and `?theme=light` open explicit variants.

Three replacement Windows computer images use an actual TradeXLabs ORB demonstration frame as the generation reference. These are illustrative workstation images, not a promise of physical hardware, a proprietary Windows app, or performance evidence. The original X video is unchanged.

Three short ORB review excerpts link to https://www.tradexlabs.io/reviews. They are labelled as ORB member experiences, not testimonials for this annual offer. See `review-sources.json`. No aggregate star rating or payout claim was reused.

## Review globe and media expansion

The supplied Fibonacci review globe now unfolds, with scroll progress, into the supplied three-row capsule layout. The same nodes interpolate in position, size, depth, and opacity; scrolling upward reverses the transition. The completed rows drift in alternating directions, pause on hover or with the motion control, and open sourced review excerpts. Keyboard-accessible review selectors, an explicit skip link, and a static reduced-motion layout are included.

Each of the five visual scenes has a unique Higgsfield thumbnail and eight-second Seedance 2.0 clip. Only the active hero clip is mounted, with static posters and reduced-motion support. The original titanium X film remains available in the asset gallery. The original abstract avatars remain archived in the asset gallery. The portrait revision below describes the current review visuals.

Open `/asset-gallery.html` to browse and download the new media. The generated chart visuals remain illustrative; they are not backtest evidence. The separate backtest explorer presents the supplied historical dataset.

## Portrait sphere revision

Ten user-provided synthetic portrait files and eight newly generated Higgsfield portraits populate the 18 globe positions. The photo-sphere follows the provided pole-weighted Fibonacci placement, 3D rotation, depth fade, momentum, hover enlargement, and spotlight interaction, while preserving the existing scroll transition into capsule rows. Stable jitter prevents resize reshuffling. Portraits are explicitly illustrative and do not depict the three quoted reviewers. No new review text or customer identities were fabricated.

## Desktop, mobile, and community revision

The community section links to the official Discord invite and the separate ORB Premium and Quant Pivots Whop ratings. Source URLs, counts, and check date are in `community-sources.json`. The app section adapts the supplied collapsible sidebar, metric cards, and dismissible banner with working preview navigation and a scripted Prop Oracle panel. The phone uses a Higgsfield 3D exploded-view film, scrubbed reversibly by GSAP ScrollTrigger with an illustrated static fallback for reduced motion. All chart and app visuals are concepts, not connected account data.

## Scroll choreography

The hero thumbnails assemble into a centered X, hold, then migrate into the existing text slots. The last statement adds “Set Your Risk. Receive Payouts from Fiji.” above the risk sentence. `#system-x` and `#system-message` link to these moments. Workstation images have reversible parallax, selected section headings and cards reveal with scroll progress, and a persistent section navigator appears after the hero. Reduced-motion preferences disable these effects and use static media.

## Backtest explorer

Located after engine rule sheets and before supported firms. Four ORB/PIVOTS series from the supplied TradeXremixmid dataset, default net of commissions. Separate equity and closed-trade drawdown views, pointer and keyboard trade inspection, and downloadable JSON/CSV. Skool Run is excluded from this presentation. Assumptions and version-mapping limitations remain visible. Run `node scripts/validate-backtests.cjs` to reconcile the eight gross/net curves and regenerate public downloads. This does not independently verify original platform exports.

## Deployment and accent palette

Vercel project: tradexlabs-founder-pro in the tradexlabs team. User-requested purple interface accents use #B88AFF on dark and #7C3AED on light, with matching borders and chart strokes. The multicolor logo remains the reference identity.

## Shared UI and latest interaction update

Reusable components live in `components/ui`, with `@/*` pointing to the project root. This matches shadcn component imports and keeps shared controls separate from page sections. `components.json` configures the shadcn paths; `lib/utils.ts` provides clsx + tailwind-merge. Tailwind v4 theme and utilities are loaded through `app/tailwind.css` and PostCSS, without replacing the existing page reset. TypeScript is already configured. Dependencies are installed locally with a lockfile.

The supplied Motion text loop is adapted for the hero, with an empty-list fallback, reduced-motion support, a pause prop linked to the hero control, and stable screen-reader text. Shared animated-outline Button and ButtonLink components retain native events and keyboard behavior. Border motion pauses outside the viewport. Prop Oracle is a scripted conversation with retry, local-only feedback, copy, and native share or clipboard fallback. No AI backend or message collection is connected. The Fiji phrase is now in the large statement body around the last thumbnail.


Typography default: use `MagicText` from `components/ui/magic-text.tsx` for new section headings and descriptive copy. This is the user-provided scroll-linked word opacity reveal, not the earlier spectral sweep. It inherits typography and uses the 90%-to-25% viewport range. Preserve existing GSAP text choreography and fully legible controls, metrics, pricing and disclosures. Reduced motion renders full text.

Candlestick DNA placement: the supplied ribbon forms a compact transition at `#research-dna`, between engine rule sheets and the historical backtest explorer. Its MagicText heading reads “From rules to research.” and its anchor opens `#backtests`. The lower footer instance has been removed. The remaining canvas initializes lazily, supports pause/play and offscreen suspension, and preserves WebGL state across React control updates.

Intact phone revision: `MobileTerminal` replaces the exploded-view film with a new Higgsfield titanium iPhone and eight-second studio rim-light animation. GSAP moves the complete hardware and HTML display together with reversible video seeking. The display preserves native phone status/navigation conventions and uses the shared TradeXLabs component palette. Overview, Research and Risk rails tabs work locally. Four research selectors read net figures and every trade from `lib/backtest-data.ts`; the small chart uses trade sequence on the horizontal axis and labels it accordingly. Results are historical, not connected account data. Mobile stacks the enlarged phone and desktop workspace for legibility. Reduced motion uses the intact still and static layout.

## Current revision: voice, workspace, and review columns

The review globe now transitions into three vertically looping testimonial columns, replacing the earlier capsule stage. These repeat the existing three sourced excerpts, with illustrative portraits and visible provenance. Desktop has three columns, tablet two, and mobile one; reduced motion shows the three unique reviews statically. Motion pauses on hover, when offscreen, when the document is hidden, or through the pause control.

Section 01 now pairs a concise inclusion summary with the supplied compact system-status card. Four TradeXLabs services have illustrative 30-day bars and expandable example incident history. The card is visibly labelled as a preview and does not claim live monitoring. Founder terms and the engine/application CTAs remain accessible alongside it.

The TradeX app preview adapts the supplied dashboard inspiration: collapsible sidebar, working panel navigation, local theme toggle, session checklist, setup cards, and full supplied research curves. Research metrics come from the same four net backtest series as the main explorer and phone. No sales, account balances, activity events, or customer statistics were invented. Panels return to their top when selected.

The application and Prop Oracle now share a voice-first console with browser speech, visible transcripts, and text fallback. Intake ends with an editable application and optional email draft. Guided mode is functional without an AI service. The server-side adapter is ready for the requested GGUF behind an authenticated HTTPS llama-server endpoint; that model is not currently hosted or connected. See [voice integration](docs/voice-integration.md) for configuration, source references, validation, and limitations.

Next.js is now 16.3.4. The lockfile's npm audit reports zero vulnerabilities at this revision.

## September 7 release: cinematic footer and explainer

The lower DNA helix is replaced by `CinematicHero` at `#founder-finale`. The supplied cinematic layout is adapted to TradeXLabs with a dimensional intact phone, four-algorithm indicator, setup details, accurate annual pricing and application/email CTAs. Desktop scroll expands and retracts the card; mobile and reduced-motion layouts are static and readable. The upper research DNA remains in place. Decorative colors are sparse multicolor highlights.

Section 01 includes “Watch the 32-second overview,” opening a native video dialog. The 31.8-second film uses ElevenLabs narration, existing Higgsfield footage and locally composed graphics and captions. Closing or pressing Escape pauses playback and returns focus to the launch button. The final film was assembled locally after the initial cloud composition failed visual review; it is not a second paid cloud render.

Production URL: https://tradexlabs-founder-pro.vercel.app. The final release passed build and TypeScript checks, desktop/mobile visual review, incident-history interaction, footer anchor checks and video dialog playback/dismissal checks. Production media duration and readiness were verified after deployment.

## September 7 update: execution preview and fit specialist

The cinematic footer now shows a Windows desktop, a preloaded server illustration and an animated NinjaScript order lifecycle on mobile as well as desktop. The phone includes a clearly marked **Payout Received** example notification. No live account, actual order, or payout is represented.

The application is framed around mutual suitability. Its eight questions cover workflow, firm/platform, accounts, bottleneck, operating discipline, risk ownership, timing and the annual commitment. The supplied OGL orb replaces the earlier CSS presence in both the guided console and the new ElevenLabs experience. It uses the SDK audio meters when connected and never opens a second microphone stream.

ElevenLabs React integration, a server-only signed-session route, the full AI specialist prompt, draft tool, and resumable provisioning script are prepared. **Live ElevenLabs activation remains pending account configuration.** The signed-in Agents page rendered blank and no agent ID/API key was available. The written assessment remains functional and the voice card labels its setup status honestly. See [activation handoff](docs/elevenlabs/README.md).

## September 15 revision: operator sequence reverted, hero tiles enter on scroll

Section 01 returns to the design and copy that shipped before the Operator Sequence was added on September 8: the "Everything installed. Nothing to assemble." heading, the three inclusions, the explainer launch, the System Status preview and the founder-rate footer. `components/ui/founder-capabilities.tsx` and `app/scroll-navigation.tsx` are restored from the 20:50 September 8 deployment and the marketing layout no longer loads `operator-sequence.css`. The sequence component, its stylesheet and `public/assets/operator-sequence/` remain on disk, unmounted. The member portal, the shared Alex / Prop Oracle dock and every API route are unchanged.

The five hero tiles no longer sit over the hero film on load. They start below the stage and rise into their row with the existing stagger during the first 30% of the scroll journey, driven by the same ScrollTrigger scrub. Reduced motion is unchanged: tiles stay hidden and the static introduction renders.
