# BTC Race 24h — Donchian Breakout Bot (divya)

[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/dikadion55-cmd/btc-race-24h-20261201-1800-divya/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/dikadion55-cmd/btc-race-24h-20261201-1800-divya/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

Entry for `btc-race-24h-20261201-1800`, account @divya-febyanti.

## Strategy

Long-only Donchian breakout on 1-minute cbBTC/USDC bars, one position, full size:

- **Buy** 100% of cash when a bar's close breaks above the highest HIGH of the
  previous 120 bars (2 hours). A close above a 2-hour high is a real breakout,
  not 1-minute noise.
- **Sell** the whole position when a close breaks below the lowest LOW of the
  previous 120 bars, or when the close falls 1.5% below the highest close seen
  since entry (trailing stop — free insurance for a hard reversal; it never
  fired on the dev window).
- Orders decided on bar `t` fill at the open of `t+1`; every signal uses only
  bars already closed. All decisions are integer (`bigint`) comparisons, so
  two runs produce byte-identical action logs. `max_slippage_bps` is 500.
- Missing minutes (no CBBTC bar) are never double-counted in the lookback.

## Dev-window result (offline backtest, exact fill model)

Tuned offline against the kit's dev bars with the harness's exact fill math
(4 bps fee, 2 bps slippage, constant-product impact vs each bar's open depth):

| Config | Net PnL | Trades | Max DD |
|---|---|---|---|
| Donchian N=120, bar extremes, full size | **+$31.49** | 4 | 1.30% |
| Buy-and-hold (reference) | +$22.75 | 1 | — |

Stability across halves: first half +$30.65 (2 trades), second half +$2.98
(2 trades) — positive in both halves. Nearby settings (N=150: +$28.43,
N=180: +$27.10, N=120 exit-60: +$25.62) are also positive, so the result is
not a knife-edge fit to one parameter value.

Sibling calibration on the same window: zeon EMA trend +$22.21, pecut
sharp-dip reversion +$12.13, andika RSI+Bollinger +$4.91.

## Grade-local

Official `grade-local` (kit CLI, `--driver process --worktree`), run 2 Dec 2026:

- **Dev PnL: +31.485967 USDC (+3.1486%)**, 4 trades, win rate 1.000
- Max drawdown 1.297%, fees 1.635712 USDC, guardrails met
- L1 regrade reproduced byte for byte
- `result_sha256 bfae48db9f9e8f4e8e85bc372de6d0012dd7fed1fa16d15d5c10e746dc2e440a`

## Files

- `main.ts` — the bot (uses the kit SDK shim in `vendor/makefun-bars.ts`,
  copied verbatim per RULES.txt; the shim is exempt from authorship counts).
- `.makefun/owner.json` — claim file naming the divya wallet.
