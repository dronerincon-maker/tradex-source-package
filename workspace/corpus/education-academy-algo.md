# TradeX Academy · algo

Educational material from the member Academy. General explanations only; not personalized advice. Historical evidence is not a prediction of future results.

## How to Read This Track

What these modules teach, and — deliberately — what they never will.

Founder Pro includes six day-one algorithms across two portfolios. Portfolio A: ORB 3.1 Institutional, ORB 4.1 Institutional, PIVOTS Institutional I, PIVOTS Institutional II (NQ). Portfolio B: ORB Multi-Asset (ES·NQ·YM), Trend Engine Scalper (NQ·GC). Each module ahead covers the same four things for its algorithm: what it is structurally, what assumptions it's built on, how to inspect it, and how to configure it for an account.

### What these modules will never tell you

Expected returns. Win rate. What result to anticipate. Any of these would misrepresent a systematic strategy as a promise, and no one — including TradeXLabs — can state in advance what a market will do. If you want to see how a system has performed historically, that's the track-record portal in your dashboard, and it comes with its own label: backtested / hypothetical, engine-sourced, slippage-disclosed, reported per-system and never summed across systems. A backtest describes the past under stated assumptions. It is not a projection of your future results.

Read the label, every time. Anything described as backtested or hypothetical is exactly that. Nothing in the algorithms track, or in the track-record portal, states or implies what you personally should expect.

## ORB 3.1 Institutional

What it is, its assumptions, how to inspect it, how to configure it.

### What it is
A systematic Opening Range Breakout algorithm. It defines a range around a session's opening period and looks for continuation once price breaks that range in a given direction.

### Its assumptions
Assumes that a meaningful share of a session's directional character is often established early, and that a clean break of the early range carries some continuation tendency. Like any structural assumption, it does not hold in every session, and the algorithm does not know in advance which sessions it will and won't hold in.

### How to inspect it
Every algorithm exposes a configuration panel and a run log inside your execution environment (set up in onboarding steps 2–3). The panel shows the parameters currently active on a given account; the log shows what the algorithm actually did, which is the only reliable way to confirm configuration matches intent. Exact screen layout and parameter naming live in that algorithm's setup guide in your dashboard — not reproduced here.

### How to configure it
Instrument scope for your account is set through your account templates in the dashboard — confirm it there rather than assuming. Configuration on any account — including whether the algorithm is enabled at all, and at what size — is a decision you make in light of that account's specific firm rules from the Playbook track. Position sizing in particular is a risk decision bound by the issuing firm's rules; it is not something this system decides for you.

### Where performance history lives
Your dashboard's track-record portal shows this system's history, labeled backtested/hypothetical, engine-sourced, slippage-disclosed. It is not reproduced or summarized here, and it is not a projection of future results.

## ORB 4.1 Institutional

What it is, its assumptions, how to inspect it, how to configure it.

### What it is
A second-generation Opening Range Breakout algorithm in Portfolio A, built on the same opening-range structural concept as ORB 3.1 with a distinct rule set and configuration surface.

### Its assumptions
Shares ORB 3.1's core assumption — early-session range and breakout behavior carry information — implemented with different parameters. The two are separate systems with separate configurations; treat them as such rather than assuming one is a strict upgrade of the other.

### How to inspect it
Every algorithm exposes a configuration panel and a run log inside your execution environment (set up in onboarding steps 2–3). The panel shows the parameters currently active on a given account; the log shows what the algorithm actually did, which is the only reliable way to confirm configuration matches intent. Exact screen layout and parameter naming live in that algorithm's setup guide in your dashboard — not reproduced here.

### How to configure it
Instrument scope for your account is set through your account templates in the dashboard — confirm it there rather than assuming. Configuration on any account — including whether the algorithm is enabled at all, and at what size — is a decision you make in light of that account's specific firm rules from the Playbook track. Position sizing in particular is a risk decision bound by the issuing firm's rules; it is not something this system decides for you.

### Where performance history lives
Your dashboard's track-record portal shows this system's history, labeled backtested/hypothetical, engine-sourced, slippage-disclosed. It is not reproduced or summarized here, and it is not a projection of future results.

## PIVOTS Institutional I

What it is, its assumptions, how to inspect it, how to configure it.

### What it is
A systematic algorithm built around calculated pivot levels — reference prices derived from prior session data — looking for price reaction or breaks at those levels.

### Its assumptions
Assumes prior-session-derived levels have some tendency to act as areas where price reacts (support/resistance behavior) or, alternately, breaks through with follow-through. Which behavior dominates varies by session and is not predictable in advance from the level alone.

### How to inspect it
Every algorithm exposes a configuration panel and a run log inside your execution environment (set up in onboarding steps 2–3). The panel shows the parameters currently active on a given account; the log shows what the algorithm actually did, which is the only reliable way to confirm configuration matches intent. Exact screen layout and parameter naming live in that algorithm's setup guide in your dashboard — not reproduced here.

### How to configure it
Instrument scope for your account is set through your account templates in the dashboard — confirm it there rather than assuming. Configuration on any account — including whether the algorithm is enabled at all, and at what size — is a decision you make in light of that account's specific firm rules from the Playbook track. Position sizing in particular is a risk decision bound by the issuing firm's rules; it is not something this system decides for you.

### Where performance history lives
Your dashboard's track-record portal shows this system's history, labeled backtested/hypothetical, engine-sourced, slippage-disclosed. It is not reproduced or summarized here, and it is not a projection of future results.

## PIVOTS Institutional II (NQ)

What it is, its assumptions, how to inspect it, how to configure it.

### What it is
A second pivot-based algorithm in Portfolio A, scoped to NQ, with its own rule set distinct from PIVOTS Institutional I.

### Its assumptions
Same structural assumption as PIVOTS Institutional I — prior-session reference levels carry some reactive or breakout tendency — applied through a distinct configuration scoped specifically to NQ.

### How to inspect it
Every algorithm exposes a configuration panel and a run log inside your execution environment (set up in onboarding steps 2–3). The panel shows the parameters currently active on a given account; the log shows what the algorithm actually did, which is the only reliable way to confirm configuration matches intent. Exact screen layout and parameter naming live in that algorithm's setup guide in your dashboard — not reproduced here.

### How to configure it
Scoped to NQ. Confirm current configuration details in your dashboard's algorithm setup guide. Configuration on any account — including whether the algorithm is enabled at all, and at what size — is a decision you make in light of that account's specific firm rules from the Playbook track. Position sizing in particular is a risk decision bound by the issuing firm's rules; it is not something this system decides for you.

### Where performance history lives
Your dashboard's track-record portal shows this system's history, labeled backtested/hypothetical, engine-sourced, slippage-disclosed. It is not reproduced or summarized here, and it is not a projection of future results.

## ORB Multi-Asset (ES·NQ·YM)

What it is, its assumptions, how to inspect it, how to configure it.

### What it is
An Opening Range Breakout algorithm in Portfolio B, configured across three index futures — ES, NQ, and YM — rather than a single instrument.

### Its assumptions
Shares the core opening-range breakout assumption, applied across multiple correlated index instruments. Because ES, NQ, and YM are correlated, running this across all three concentrates exposure to the same underlying market condition rather than diversifying it — a configuration detail worth understanding, not a performance claim.

### How to inspect it
Every algorithm exposes a configuration panel and a run log inside your execution environment (set up in onboarding steps 2–3). The panel shows the parameters currently active on a given account; the log shows what the algorithm actually did, which is the only reliable way to confirm configuration matches intent. Exact screen layout and parameter naming live in that algorithm's setup guide in your dashboard — not reproduced here.

### How to configure it
ES, NQ, YM by design. Per-instrument enable/disable is a configuration decision — check your dashboard's setup guide for the current control surface. Configuration on any account — including whether the algorithm is enabled at all, and at what size — is a decision you make in light of that account's specific firm rules from the Playbook track. Position sizing in particular is a risk decision bound by the issuing firm's rules; it is not something this system decides for you.

### Where performance history lives
Your dashboard's track-record portal shows this system's history, labeled backtested/hypothetical, engine-sourced, slippage-disclosed. It is not reproduced or summarized here, and it is not a projection of future results.

## Trend Engine Scalper (NQ·GC)

What it is, its assumptions, how to inspect it, how to configure it.

### What it is
A shorter-duration, trend-following algorithm in Portfolio B, scoped to NQ and GC, designed around faster entries and exits than the ORB or PIVOTS families.

### Its assumptions
Assumes short-term directional momentum has some tendency to persist over the algorithm's holding window. Momentum persistence is a well-known, well-studied assumption in systematic trading generally — it is also well known to be regime-dependent, meaning it does not hold uniformly across all market conditions.

### How to inspect it
Every algorithm exposes a configuration panel and a run log inside your execution environment (set up in onboarding steps 2–3). The panel shows the parameters currently active on a given account; the log shows what the algorithm actually did, which is the only reliable way to confirm configuration matches intent. Exact screen layout and parameter naming live in that algorithm's setup guide in your dashboard — not reproduced here.

### How to configure it
NQ and GC by design. Confirm current per-instrument configuration in your dashboard's setup guide. Configuration on any account — including whether the algorithm is enabled at all, and at what size — is a decision you make in light of that account's specific firm rules from the Playbook track. Position sizing in particular is a risk decision bound by the issuing firm's rules; it is not something this system decides for you.

### Where performance history lives
Your dashboard's track-record portal shows this system's history, labeled backtested/hypothetical, engine-sourced, slippage-disclosed. It is not reproduced or summarized here, and it is not a projection of future results.

