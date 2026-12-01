# Portable QuantX workbench

This package has no TradeX auth, database, branding asset, or navigation dependencies.
It is shared by `site/` (TradeX Quant Lab) and the separate `quantx-studio/` app.

## Connect an existing platform

1. Copy this folder into the target repository or publish it to your private registry.
2. Mount `<QuantWorkbench brand="quantx" apiBase="/api/quant" />` and import `styles.css`.
3. Supply the CSS font variables `--font-poppins`, `--font-montserrat`, and `--font-geist-mono`, or replace them with your brand typography.
4. Implement GET/POST/DELETE `/api/quant`. `quantGateway(request, verifiedUserId)` provides a Next/Node adapter. Pass the existing platform's verified user ID; never trust a client-supplied identity.
5. Set an HTTPS `QUANT_WORKER_URL`, private `QUANT_WORKER_TOKEN`, and an explicit `QUANT_ALLOWED_USER_IDS` allowlist until the platform's membership/quota policy is connected. Keep the token server-side.
6. Set the worker `QUANT_DEPLOYMENT=hosted`. Remote vectorbt execution remains off without `VECTORBT_COMMERCIAL_LICENSE_CONFIRMED=1` after license clearance.
7. Replace the local browser library with tenant-isolated persistence if needed. The version-1 JSON strategy bundle already roundtrips between both products. Research receipts are separate, immutable exports; importing a blueprint does not import performance claims.

## Scope

- Daily, long-only equity strategies: SMA crossover, Wilder-style RSI reversion, and prior-channel breakout.
- Prompt compilation through a clearly labelled template parser or optional Anthropic SDK call.
- vectorbt backtest/sweeps; NautilusTrader event replay; RD-Agent hypothesis validation/export.
- CSV format: `date,open,high,low,close,volume`, ascending unique ISO dates, 100–5,000 rows.
- The browser never executes generated Python. Live brokerage execution is not exposed.

The private worker API is documented in `integrations/quant-engine/README.md`.
