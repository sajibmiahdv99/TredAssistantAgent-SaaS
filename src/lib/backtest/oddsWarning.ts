// Warn-only pre-trade odds check for the execution pipeline.
// Uses the time-machine Monte Carlo engine. Never blocks an order — returns a
// warning string when the replay odds lean strongly toward the stop, else
// null. Everything is best-effort: any failure resolves to null (no check).

import { simulateOdds, type OddsResult } from "./timeMachine.server";

export const ODDS_WARN_GAP_PP = -15; // "strongly toward the stop"
export const ODDS_CHECK_TIMEOUT_MS = 8_000;

/** Human-readable warning when the odds lean strongly toward the stop. */
export function oddsWarningForResult(r: OddsResult): string | null {
  if (r.verdict.gapPp > ODDS_WARN_GAP_PP) return null;
  const decided = r.outcomes.target + r.outcomes.stop;
  const targetShare = decided > 0 ? (100 * r.outcomes.target) / decided : 0;
  return (
    `Pre-trade odds for ${r.symbol} ${r.side}: target hit first in ${targetShare.toFixed(1)}% ` +
    `of ${decided} decisive replays vs ${r.verdict.breakevenPct.toFixed(1)}% needed to break even at ` +
    `${r.reward_r.toFixed(2)}R (gap ${r.verdict.gapPp.toFixed(1)}pp — ${r.verdict.label}). ` +
    `Past days: ${r.history.target} target / ${r.history.stop} stop / ${r.history.neither} open ` +
    `over ${r.history.days} days. Executing anyway.`
  );
}

export type OddsCheckParams = {
  symbol: string;
  side: string; // "long" | "short"
  entry: number | null;
  stop: number | null;
  target: number | null;
};

/** Entry/stop/target must exist, be positive, and sit on the right sides. */
export function hasValidGeometry(p: OddsCheckParams): boolean {
  if (p.entry == null || p.stop == null || p.target == null) return false;
  if (!(p.entry > 0 && p.stop > 0 && p.target > 0)) return false;
  if (p.side === "long") return p.stop < p.entry && p.entry < p.target;
  if (p.side === "short") return p.target < p.entry && p.entry < p.stop;
  return false;
}

/**
 * Run a capped simulation (30d lookback, 12h horizon, 2,000 replays) with a
 * hard timeout. Returns the warning, or null when the trade looks fine, the
 * inputs are unusable, or the check fails/times out.
 */
export async function checkOrderOdds(p: OddsCheckParams): Promise<string | null> {
  if (!hasValidGeometry(p)) return null;
  try {
    const r = await Promise.race([
      simulateOdds({
        symbol: p.symbol.toUpperCase(),
        side: p.side as "long" | "short",
        entry: p.entry as number,
        stop: p.stop as number,
        target: p.target as number,
        lookbackDays: 30,
        horizonHours: 12,
        replays: 2_000,
      }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), ODDS_CHECK_TIMEOUT_MS)),
    ]);
    if (!r) return null;
    return oddsWarningForResult(r);
  } catch {
    return null; // best effort — a failed check must never block an order
  }
}
