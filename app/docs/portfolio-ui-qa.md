# Algorithm portfolio and immersive VSL

Updated September 28, 2026. Target: `tradexlabs-founder-pro`.

The portfolio follows community proof. The chapter strip was removed. The supplied video-expansion reference was adapted into a scoped GSAP timeline, with the existing 32-second film, explicit audio choice, pause controls, captions, visibility pause and reduced-motion fallback. It uses native page scroll and the existing Lenis clock. No global wheel interception or forced return to the top was introduced.

The new section uses shadcn/Radix tabs, Tailwind utilities and scoped CSS. It compares four documented reports: ORB 3.1, ORB 4.1, Pivots I and Pivots II. These are the four available ORB/Pivots research variants, not the six illustrative labels in the reference screenshots. The heading and editorial grid follow the supplied reference.

## Data

Owner source: https://drive.google.com/drive/folders/1kSbnoXhrHKxD5kiakMiQbtNMe_B22ni3

The eight original net/gross CSV trade exports were downloaded through the connected Drive account. `scripts/audit-portfolio-sources.py` reconciles all 13,950 dates and cumulative P&L observations exactly against `lib/backtest-equity.json`. It checks backtest account type, chronology and trade-P&L sums. There are 6,975 trades across four reports, with commissions included by default. Source-normalized CSV hashes and original file IDs are in `public/data/portfolio-provenance.json`; raw exports stay in deployment-excluded `.qa/portfolio-sources`.

Individual curves align on actual calendar dates, with no extrapolation outside each report, no downsampling and no invented composite. Inspection uses the final closed trade on each selected date. Different sizing and test windows are disclosed. Hypothetical results, zero slippage and closed-trade drawdown limitations remain adjacent to the charts. Original trade exports are linked per algorithm. The installed product configuration is not inferred from a historical research name.

## Verification

- Source reconciliation: eight series, 13,950 exact matches.
- Unit suite: 125 checks passing, including source hashes/counts/P&L/commissions, calendar alignment, duplicate-date closes and date-range boundaries.
- Research suite and production build pass.
- Browser: desktop 1280px and mobile 390px, no horizontal overflow. Net/gross toggles, family filters, individual curve switches, last-series guard and keyboard date inspection work. Chapter strip absent. Proof Continue links to the new portfolio.
- VSL: muted autoplay observed, 1280 by 900 viewport reached exactly, reverse scroll contracts the frame. Video uses contain so embedded text remains visible. Reduced-motion and reduced-transparency rules are implemented; OS preference emulation was not exercised.

An initial SVG title hydration mismatch was fixed by using one text node. No content or timing is inferred from the decorative reference video.

Alex and Oracle now carry the 17-record v2 public corpus, including the source-backed portfolio and updated research methodology. Private account evidence remains separately gated.

## Supplied chart and voice components, September 28 follow-up

The screenshot-style multi-system comparison remains the default directly after community proof. Added an Equity & drawdown mode, with an algorithm selector, calendar-year ranges, optional before-fees comparison, exact trade inspection and an expandable data table. Each strategy card opens its own detail chart. Closed-trade drawdown is calculated against the full historical high-water mark before slicing dates. Dollar P&L is never presented as account value, cost basis or percentage return. The supplied component's generated sample portfolio is not shipped.

The supplied RSI/MACD component is adapted in Signal Room under Market > RSI + MACD. It uses the currently revealed bars from the existing demo, imported snapshot or connected browser companion. The source label remains visible. Wilder RSI uses a neutral 50 for flat prices. MACD uses SMA-seeded EMAs, with explicit warm-up states. No future bars enter replay calculations. Existing scenario charts are preserved.

The supplied OGL voice orb now appears in the shared Alex/Oracle dock as well as the fit assessment. It samples the existing ElevenLabs input/output volume API. No additional microphone stream is opened by the visual. Text sessions do not sample audio. Shared styles cover both marketing and member routes.

Verification: 133 unit checks pass, including eight new source drawdown, calendar-range, Wilder RSI and MACD/replay cases. Research checks and production build pass. Browser checks at 1280 and 390 pixels cover comparison/detail switching, ORB selection, date ranges, fee overlay, keyboard trade inspection and no horizontal page overflow. Signal Room range selection and replay warm-up work. Light-theme readout contrast was corrected to use the workspace tokens. The Oracle text session connects successfully with the shader canvas mounted at 72 pixels. Physical microphone/speaker audio quality was not tested.

Four additional live agent checks passed against production: Oracle documented algorithms, source reconciliation, no invented six-strategy evidence, and Alex portfolio knowledge. Combined with the preceding 22 checks, 26 recorded agent assertions pass across the public-source release.

Published follow-up: `dpl_8ta4rLaB9LVdZVYEbF3APpuGUzxb`, production ready at https://tradexlabs-founder-pro.vercel.app/ . Canonical browser check confirms the algorithm section follows `#setup`, the chapter strip is absent, detail selection works, Pivots II net P&L is $83,560.60 and maximum closed drawdown is $6,619.50. No production browser errors were observed.

Owner placement correction: removed the standalone Supported Firms marketing block. There is one portfolio section, directly between community proof and ProductPreviews. The pre-existing firm FAQ retains the `supported-firms` anchor so Oracle citations keep a relevant destination.

Placement correction published as `dpl_CeU3Qji8buiodmAn1uuxpfSkJWZ3`. Canonical user tab reloaded and verified: one portfolio section, previous sibling `setup`, next sibling `app-preview`, no standalone firms section or removed heading. Opened Algorithms in the user’s existing tab.


## Simplified chart, interactive gallery and three proof posts

The owner's next component reference supersedes the comparison/detail UI in section 03. The final section uses a pale-gray, five-card interactive gallery above one Line Chart 9 adaptation. Four cards select the four verified algorithms; the fifth, Full suite, scrolls to the existing fit assessment. The gallery is the same dependency-free standalone file at `public/motion/algorithm-gallery.html`. Original inline SVG artwork replaces the reference artwork. Its 640 by 480 canvas scales responsively; a 7.6-second loop, 500ms focus/hover transitions, play/pause, arrow-key navigation, and reduced-motion handling are included. Timings are suggested reconstruction values from the owner, not extracted keyframes.

The chart uses the original net trade observations, dates and verified summary figures. There is no combined portfolio return or demo balance. Source links and backtest limitations remain visible. Explicit unique yearly ticks fix duplicate React keys from same-day trade timestamps without dropping observations.

Section 02 now contains exactly three original public posts: $13,812.50, $5,587.08 and $3,864.66. These remain accurately labeled account P&L, not cash payouts. The existing horizontal layout and automatic scroll distance are retained. The standalone Supported Firms block remains removed.

Local browser verification: all four algorithm selections update the chart and figures; keyboard card navigation and activation work; chart keyboard tooltip responds; play/pause labels reflect state; Full suite reaches the assessment. Desktop 1280px and mobile 390px layouts checked, with no horizontal overflow. A mobile caption/control collision was corrected. Final local error/warning log is empty. Reduced-motion behavior was reviewed in code; OS preference emulation was not exercised. Unit suite: 133 checks pass. Research and production build checks are recorded with the release.

The gallery/three-proof release was published as `dpl_B81Vee3G1EQ1kaPwVQk7X2AECNsF`. Fresh production DOM verification found one portfolio, its standalone gallery, exactly three proof articles, and no Supported Firms marketing block.

## Combined workspace and shorter funnel

Owner follow-up removes the full When Pressure Hits editorial scene and merges the upper desktop/mobile showcase into the cinematic product section near the footer. There is now one TradeXWorkspace and one MobileTerminal. The former decorative phone and desktop thumbnail are replaced by these interactive components; the existing execution animation is available in the workspace Server tab. The upper Step Back / Stay Close block and its long sticky device section are removed.

New copy: “Go take that hike. Your rules keep running.” Supporting copy ties the claim to managed execution and operator control, with oversight and preview status retained next to the product. The short closing invitation says “Fit comes first” and leads to the existing assessment. The assessment heading is “Show us your plan.” No income claim, new eligibility rule or artificial seat counter is added.

A scoped useGSAP timeline preserves the card expansion, depth and phone reveal, using natural scroll instead of the old multi-screen pin/hold/exit sequence. Interactive content remains in view after the reveal. Reduced motion shows the complete static content. Existing #app-preview, #device-experience and #backtests anchors remain. Mobile uses Desktop/Mobile buttons to avoid stacking two full device presentations; its research link switches back to Desktop and opens Research.

Verification: TypeScript and production build pass, including all eight source-series and research arithmetic checks. Browser checks at 1280px and 390px verify a single workspace, absent removed copy, working Server animation pause, source-backed Research selection, mobile views, research handoff and Risk rails panel. Mobile asset overflow was corrected with clipping on the containing section; page width equals viewport width. Fresh local browser load logged no errors. The reveal begins at scale .86 with a 70px lift and approaches full scale at the workspace. Reduced-motion rules were inspected in source rather than OS emulation.

Merged-workspace release: `dpl_5cjpRxfswaqBrTGdiHkMyRSKopJW`, READY and aliased to https://tradexlabs-founder-pro.vercel.app/ . Canonical page reloaded and verified: pressure/editorial copy absent, old workspace pitch absent, no standalone firms block, three proof posts, one workspace located in the cinematic footer, and the new intro. The live Server tab opens its execution preview. No production browser errors were observed.

## Stack-to-spread algorithm showcase

The owner's supplied Hyperiux Vault StackLoader component replaces the active pale-gray iframe gallery in section 03. Its upward entrance, layered scale, vertical spread and SplitText rotation are adapted to a 3.5-second, section-local GSAP timeline. It begins when the showcase enters view, with Skip intro and Replay controls. The permanent result is four selectable algorithm cards, arranged in a row on desktop and two columns on mobile. The original standalone HTML file remains available as an earlier deliverable but is no longer embedded in the funnel.

Both the animated tiles and selectable cards draw all original net observations by calendar date from the verified source. Thumbnail scales are independent and disclosed. The existing full chart, source links, hypothetical-result labels and four report names remain unchanged. Selection is native React rather than an iframe message bridge. Arrow keys and Home/End change the algorithm and move focus. Replay preserves selection. Reduced motion shows the usable cards immediately without the intro, and GSAP/SplitText cleanup supports preference changes and unmounting.

Verification: TypeScript and production build pass, including the existing eight-series source and research validations. Browser checks at 1280px, 390px and 320px show no horizontal overflow. All four algorithm selections display their original P&L, trade count, drawdown and profit factor. Skip removes the overlay and restores keyboard access immediately; replay and keyboard navigation work. Rendered thumbnail vertex counts match each full series plus its zero origin (2,177; 1,863; 979; 1,960). A fresh local browser load has no errors or warnings. Reduced-motion behavior was inspected in source; OS preference emulation was not exercised.

Published as `dpl_8xawmpDgUYQ4DWE7RnkZMENiDe2x`, READY at https://tradexlabs-founder-pro.vercel.app/ . Canonical browser reload confirms four native cards, no gallery iframe, working ORB 4.1 selection ($58,563.50 net), replay/skip preserving selection, three proof posts, absent pressure and standalone firms sections, no horizontal overflow and no production browser errors.

## App after backtests and leaner automation copy

Owner correction moves the existing immersive app section into the main funnel, immediately after AlgorithmPortfolio and before Community. There is one desktop/mobile workspace, no app duplicate in the footer, and the same scoped parallax reveal. The root anchor is now app-preview; the former founder-finale anchor remains as an alias. The bottom section navigator includes App in the same position, and the portfolio CTA says See the app. Mobile research handoff and the backtests anchor are preserved.

The full Founder Terms / Straight Talk horizontal section and its renderer were removed at the owner's explicit request. No replacement marketing section was added. The footer links to Offer FAQs, with an existing-layout What's included answer listing the algorithms, managed server, app and support. The workspace's overview now leads with the automation setup rather than repeating the backtest view.

Copy now centers on four algorithms and automated execution. App headline: Go fishing. Let your algos trade. The adjacent sentence states that the user sets limits and monitors risk. Repeated pricing totals, proof descriptions, tags, overview banners, captions, closing invitations and duplicate footer risk paragraphs were cut. Original proof images, dates, source links, account-P&L labels, hypothetical backtest limitations, full annual billing amount and AI consent text remain. The source series and offer amounts were not changed.

Verification: TypeScript, production build and all eight source-series/research validations pass. Browser checks at 1280px, 390px and 320px confirm the DOM order, no Founder Terms section or promise copy, one workspace outside the footer, working Server/Research panels, mobile switch and research handoff, zero horizontal overflow and no missing on-page anchors. The card expansion and intro fade were observed at the new location. Local browser logs show no errors or warnings. Reduced-motion handling is unchanged and reviewed in source.

The public assistant corpus was updated to v3 so setup points to app-preview and terms/support points to founder-questions. Its community-proof count now matches the three published images. This is a citation maintenance change, not a rule-policy update. All 55 public-knowledge and voice-session tests pass. The initial page release is dpl_EueYD8zFNRAgn43MoFwoQJEwHgTo; canonical checks confirm the new sequence, one app, absent terms section, visible full annual price and no broken page anchors.

Final release: `dpl_J9i2VmxPTZPyerGz6FdcRfqxYpWK`, READY and aliased to the canonical Founder Pro site. Both existing live tabs were refreshed. The production DOM confirms algorithm-portfolio > app-preview > community, three proof posts and no Founder Terms section. GET /api/voice/knowledge confirms public-2026-09-28-v3, 17 public sources, available=true and no private-account access.


## Alex gradient orb

The owner-supplied GradientOrb shader replaces only the large orb above Alex in the fit assessment. The supplied blue, purple and orange noise mixing, breathing glow and rotation are retained, with the existing ElevenLabs input/output meter driving a subtle pulse. No additional microphone stream is opened. Prop Oracle and the compact voice console retain their existing artwork.

Three.js / React Three Fiber load as a separate client chunk when the assessment approaches the viewport. Rendering switches to demand mode offscreen, in a hidden tab, or under reduced motion. A static gradient fallback protects the assessment when WebGL is unavailable or lost. Declarative scene resources are disposed on unmount. Transparent rendering blends with the existing panel; the original responsive 260px/190px/220px dimensions remain.

Validation: TypeScript and production build pass, including source/research checks. All 55 public knowledge and voice-session tests pass. Desktop 1280px and mobile 390px show one new canvas, no old fit orb and no horizontal overflow. Written assessment and return-to-voice correctly remount the orb. Browser logged no errors. Three.js r186 emits a non-blocking Clock deprecation warning from R3F internals. Reduced-motion and context-loss handling were reviewed in source; no real microphone conversation was started.

Published as `dpl_BQn2ekedGExHSBWRrpR84zb2EGQR`, READY and aliased to https://tradexlabs-founder-pro.vercel.app/ . Canonical browser reload confirms one new Alex orb and no old fit orb; funnel order is unchanged. Local browser verified offscreen pause.


## Official ElevenLabs agent orbs

The owner requested the official ElevenLabs Orb, superseding the prior gradient artwork for Alex. Both Alex and Oracle now share the installed official component, with separate palettes, actual state and volume inputs, and optional text starters. Browser QA corrected asynchronous starter delivery and stale disconnect events when switching assistants. See docs/voice-qa/official-orb-20260928.md for installation provenance, validation and scope.

Production release `dpl_AJr2FG369hY5DUPwSznVrsicXHNg` is READY at https://tradexlabs-founder-pro.vercel.app/ . Canonical browser reload verifies ready official canvases for Alex and Oracle, new starter controls and no browser errors. The large fit assessment also completed a real text reply, visibly transitioned to thinking, returned to idle text mode, and ended successfully.

## Shorter app entry and Three.js Community, 2026-09-29

Removed the 04 / Your automation app eyebrow, Go fishing / Let your algos trade headline, adjacent intro copy and skip/explore prompts. The interactive desktop/mobile workspace stays immediately after the algorithm backtest and before Community. Its GSAP reveal now runs from the card entering the viewport to 15% from the top, with no empty introductory scene.

Community is now one compact section instead of two horizontal panels. An original Three.js sculpture links a beveled TradeX X to setup, research and support nodes. Native buttons select a node and update one short sentence. The existing Discord destination and both Whop product-review links remain. Old dated Whop rating totals were removed with the long reviews panel; no new ratings, member counts or community activity were invented. Three.js loads near the viewport, stops rendering continuously when paused, offscreen, hidden or reduced-motion, and disposes geometries, materials and WebGL resources on unmount. An inline SVG fallback keeps a visual in browsers without WebGL.

Reviews now retain three columns at desktop widths of 800px and above, including smaller laptop viewports that previously showed two. Narrower screens retain one readable column. Globe-to-column target positions use the same breakpoint. Reduced motion shows the three unique reviews in a static three-column row on desktop and a single column on mobile.

Validation: TypeScript and production build pass, including all existing source-series and research validations. Browser checks at 1280px, 900px and 390px verified ready Three.js rendering, each community topic, keyboard activation, pause/resume, offscreen pause, three desktop review columns, preserved mobile app switching, absent intro copy, correct portfolio > app > community order, zero horizontal overflow and no broken on-page anchors. Local browser reported no warnings or errors. Reduced-motion and WebGL-loss behavior were reviewed in source; OS preference emulation and forced context loss were not exercised.

Initial release dpl_4YQakGgfn1KjLCTPkJkwT3e5zvM5 became READY and was aliased to the canonical domain. The first live check showed the static graphics fallback; a clean reload rendered the complete Three.js sculpture and a local production-mode server also rendered successfully. The precise transient failure was not reproduced. Added scoped initialization/render diagnostics and a Reload community visual button only when graphics fail, so the visual can remount without restarting the page or losing the selected topic. The default fallback stays readable and Discord/topic controls remain usable.

Final follow-up release: dpl_4JSrq8duVDcRrjTcjsQM3TA1kdBo, READY and aliased to https://tradexlabs-founder-pro.vercel.app/ . Vercel's production build, TypeScript and source/research checks pass. Renderer state is now exposed as loading, webgl or fallback to distinguish a pending lazy-loaded chunk from an actual graphics failure. The earlier static view could also have been pending chunk loading; no initialization or rendering error was captured on that visit.

## Scroll-driven Community, paired proof and automation copy, 2026-09-29

The follow-up keeps the compact Community artifact and ties the circular rails to scroll progress through scoped useGSAP and ScrollTrigger. Illuminated arcs and beads make the rotation visible. Forward and reverse scroll were verified locally by observing progress from .465 to .955 and back to .465. Visibility, pause, reduced motion and cleanup behavior remain. The member badge reads 5,700+, rounded down from the public Discord invite API's approximate 5,764 count captured September 29. It is a dated snapshot, not a live counter.

The proof carousel still has exactly three slides and the same horizontal travel. Each now contains two evidence items: two Tradesyncer account P&L screenshots, two original prop-firm payout certificates and two evaluation/funding certificates. New certificate files match the public TradeX assets by SHA-256; names were already obscured in those assets. See proof-sources-20260929.md. Original certificate content is not generated or redrawn. Full certificate windows use explicit SVG clipping so adjacent collage content cannot bleed into letterboxed space. Native dialogs show each item larger with a source link. A mobile focus handler was corrected so pressing an enlarge button does not move the slide before the click lands. Actual NinjaTrader profit screenshots remain pending from the owner; existing Tradesyncer images are correctly labeled.

Each review now consistently uses its assigned illustrative portrait in the globe, three columns and expanded dialog: Noah portrait-10, Tim portrait-07, Sofia portrait-03. Opening Sofia from the text picker confirms the corresponding portrait, fixing a prior stale portrait-selection path. Disclosures that portraits are illustrative remain.

Copy now emphasizes removing emotion from execution, four configured algorithms, automation and AI support. Hero: Take emotion out of execution. Four algorithms. Automated rules. AI support. Portfolio: Rules over reactions. Inspect the backtests. Workspace: Your rules. In control. The AI FAQ separates assistant support from algorithmic order execution. Alex's entry asks about emotion, execution or setup. Billing amounts, risk context and consent are unchanged.

The public knowledge corpus is public-2026-09-29-v1 and describes the evidence distinctions and dated member count. All 60 targeted public-knowledge, voice-session and orb-state tests pass. Production build, TypeScript and all existing source/research validations pass. Mobile 390px checks verify visible hero copy, zero horizontal overflow, two proofs per slide, complete payout and funding certificates, usable dialogs, consistent review portraits and WebGL community rendering. Desktop column count was verified at 1280px and 900px earlier in this release. Local logs have no errors; the existing R3F THREE.Clock deprecation warning is non-blocking. Reduced motion was reviewed in source, not OS-emulated. No real microphone conversation was started in these follow-up checks.

Published as dpl_3ZpsJsLheCraKbyVc4jpFLgP3eD4, READY and aliased to https://tradexlabs-founder-pro.vercel.app/ . Canonical production checks confirm the new hero copy, exactly three proof articles with two items each, correct portrait sources, portfolio > app > community order, 5,700+ badge, ready WebGL canvas, three desktop review columns and no page overflow. The public voice knowledge endpoint returns available=true, public-2026-09-29-v1 and 17 sources. Browser logs contain no errors; the previously recorded THREE.Clock deprecation remains. Graphify was updated after code edits, retaining existing SQL dependency and parser warnings unrelated to this change.

The final production interaction check at 1057px exposed the same focus-before-click movement on desktop. The carousel now brings a panel into view only for focus-visible keyboard navigation, never pointer focus or focus inside an open proof dialog. Local verification confirms the Tradeify proof opens on the first click and Tab from the second slide still brings the third slide's community link fully into view. TypeScript passes after this correction.

Final correction release: dpl_CXRL3abzxMHPEzw35ubAfjeQkpSL, READY and aliased to the canonical Founder Pro domain. Vercel production build, TypeScript and research checks pass. This supersedes dpl_3ZpsJsLheCraKbyVc4jpFLgP3eD4 with the pointer-focus correction only.

A separate canonical production QA tab confirms that one click on Enlarge Tradeify opens the correct Tradeify $3,500 dialog. Temporary QA tabs were closed after verification.
