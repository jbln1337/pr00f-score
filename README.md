# PR00F Score

**Paste a Solana token address, get a 0–100 rug-risk score in plain English, before you buy.**
Telegram bot + web/Mini App. Built for the CoinGecko × Superteam *Long Tail* hackathon, Consumer Apps track.
No buy buttons, no wallet balances: read-only token check. Not financial advice.

**Live demo:** https://pr00f-score.pr00f.workers.dev

Screenshots (dark terminal UI): `shots/jup.png`, `shots/bonk.png`, `shots/pump.png`. Raw outputs: `samples/`.

## Setup (≈1 minute, Python 3.9+, no dependencies)
```bash
cp .env.example .env        # put your CoinGecko key in COINGECKO_API_KEY
python3 server.py           # web UI + API proxy on http://localhost:8080
python3 bot.py              # Telegram bot (needs BOT_TOKEN in .env)
python3 score.py <MINT>     # CLI report
```
The key lives only in the backend (`server.py`/`bot.py`); the browser calls `/api/score?address=…`. `.env` is git-ignored.
Optional `HELIUS_API_KEY` (free Helius account) is used for all Solana RPC calls and is what makes top-10 holders work on fresh tokens. Free public RPCs often omit that data. You can still set `SOLANA_RPC_URL` as a fallback/override.
For a Telegram Mini App, host `server.py` over HTTPS and set it as the bot's menu-button web app URL.

## Deploy on Cloudflare Workers
`src/worker.js` is a JS port of `server.py` (same scoring). `src/worker.bundle.js` is the same worker with `web/index.html` inlined (what runs in the live demo).
```bash
npx wrangler deploy                         # uses wrangler.toml, serves web/ as assets
npx wrangler secret put COINGECKO_API_KEY   # paste your key; never commit it
npx wrangler secret put HELIUS_API_KEY      # optional; never commit it
```
The Worker returns a JSON error if the CoinGecko secret is missing. Redeploys must keep existing `secret_text` bindings.

## How CoinGecko API is used (core)
Base `https://pro-api.coingecko.com/api/v3/onchain/networks/solana`, header `x-cg-pro-api-key`:
- `/tokens/{addr}`: price, FDV, market cap, 24h volume, total liquidity
- `/tokens/{addr}/info`: security & trust data: mint/freeze flags, honeypot flag, holder count, top-10 distribution, GT score, dev holding
- `/tokens/{addr}/top_holders`: top holder shares
- `/tokens/{addr}/pools`: pools, DEX, creation time (pool age), 24h buys/sells, per-pool liquidity/volume (also fallback numbers for fresh pump.fun tokens)

Every number except the authority flags comes from CoinGecko; the score is computed from these signals.

## How Solana is used
- Solana JSON-RPC `getAccountInfo` (jsonParsed) reads the SPL **mint account** directly: mint authority, freeze authority, supply, decimals, token program. This is the source of truth for authorities (CoinGecko flags are the fallback).
- Supply from RPC × CoinGecko price gives FDV when CoinGecko has none (new bonding-curve tokens).
- `getTokenLargestAccounts` computes top-10 concentration when CoinGecko has no holder data. With `HELIUS_API_KEY` this works on fresh pump.fun tokens; public RPCs often refuse or omit it.

## Scoring (`score.py`, transparent heuristics)
Points add up to 100: active mint authority (25), active freeze (20), honeypot flag (40), top-10 concentration (up to 25), liquidity size (up to 25), pool age (up to 15), liquidity/FDV (up to 8), sell pressure (8), low GT score (5), dev holding (8). Every point is explained in the report. LOW <25, MEDIUM <50, HIGH <75, EXTREME ≥75.

## What was built since Dec 1
PR00F is an existing Solana token-check project (bot @ProofL7srBot, pr00fapp.com). **Everything in this repository is new and separate, written from scratch from Dec 3 2026:** the PR00F Score engine, CoinGecko onchain integration, scoring model, bot module, web UI and proxy. No code from the existing PR00F services is included.

## Limitations
- Heuristic, can miss scams or flag legit tokens (e.g. team vaults count as top holders). Not financial advice.
- LP burn/lock status isn't exposed by the API; LP info = main pool, DEX, liquidity share, liquidity/FDV.
- Without `HELIUS_API_KEY`, fresh pump.fun tokens may lack holder data on free public RPC (shown as n/a, scored as a small risk).

## Attribution
Market, pool and security data provided by [CoinGecko API](https://www.coingecko.com/en/api) (onchain data via GeckoTerminal). Shown in the UI footer and in every bot report.
