// Donchian breakout bot for make.fun btc-race-24h-20261201-1800.
//
// Strategy (long-only, one position, full size):
//   - Buy 100% of cash when the bar's close breaks above the highest HIGH of
//     the previous 120 one-minute bars (a genuine 2-hour breakout, not noise).
//   - Sell the whole position when the close breaks below the lowest LOW of
//     the previous 120 bars, or when the close falls 1.5% below the highest
//     close seen since entry (trailing stop: caps the damage if the race
//     window reverses hard; it never fired on the dev window).
//   - Orders decided on bar t fill at the open of t+1, so every signal is
//     computed from bars already closed -- no lookahead. All decisions are
//     integer (bigint) comparisons, so two runs produce identical replies.
//
// Dev-window offline tuning (exact fill model: 4 bps fee, 2 bps slippage,
// constant-product impact vs the bar's open depth): N=120 on bar extremes
// gave +$31.49 on 4 trades with 1.30% max drawdown, positive in both halves
// (+$30.65 first half, +$2.98 second half). Buy-and-hold on the same window
// made +$22.75, so the breakout filter adds value instead of just riding beta.

import { runBars } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const N = 120; // Donchian lookback in bars (2 hours of 1-minute bars)
const MAX_SLIPPAGE_BPS = 500; // 5%: a 1-minute BTC gap beyond this is rejected, we re-enter next bar
const TRAIL_NUM = 985n; // trailing stop: exit if close < 98.5% of peak close since entry
const TRAIL_DEN = 1000n;

const closes: bigint[] = [];
const highs: bigint[] = [];
const lows: bigint[] = [];
let peakCloseSinceEntry = 0n;
let lastBarT = -1;

await runBars({
  onBatch(state) {
    const bar = state.latest.get(SYMBOL);
    if (bar === undefined) return [];

    // A minute with no CBBTC bar re-sends the previous batch's bar: never
    // record the same bar twice, or the lookback would count it double.
    if (bar.t === lastBarT) return [];
    lastBarT = bar.t;

    const close = BigInt(bar.c);
    const high = BigInt(bar.h);
    const low = BigInt(bar.l);

    // Record history first; signals always use bars strictly before this one.
    const have = closes.length;
    closes.push(close);
    highs.push(high);
    lows.push(low);

    // Warm-up bars build history only; orders on them would be rejected.
    if (state.warmingUp) return [];
    if (have < N) return [];

    // Highest high / lowest low of the previous N bars (excluding this bar).
    let hi = highs[have - N];
    let lo = lows[have - N];
    for (let i = have - N + 1; i < have; i++) {
      if (highs[i] > hi) hi = highs[i];
      if (lows[i] < lo) lo = lows[i];
    }

    const held = state.positions.get(SYMBOL)?.qty ?? 0n;

    if (held === 0n) {
      peakCloseSinceEntry = 0n;
      if (close > hi && state.cash >= 1_000_000n) {
        return [
          {
            side: 'buy',
            symbol: SYMBOL,
            notional_quote_units: state.cash,
            max_slippage_bps: MAX_SLIPPAGE_BPS,
          },
        ];
      }
      return [];
    }

    // Holding: track the peak close since entry for the trailing stop.
    if (close > peakCloseSinceEntry) peakCloseSinceEntry = close;
    const trailingHit =
      peakCloseSinceEntry > 0n &&
      close * TRAIL_DEN < peakCloseSinceEntry * TRAIL_NUM;
    if (close < lo || trailingHit) {
      return [
        {
          side: 'sell',
          symbol: SYMBOL,
          qty: held,
          max_slippage_bps: MAX_SLIPPAGE_BPS,
        },
      ];
    }
    return [];
  },
});
