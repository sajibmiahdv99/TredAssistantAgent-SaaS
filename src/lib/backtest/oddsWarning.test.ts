import { describe, it, expect } from "vitest";
import {
  oddsWarningForResult,
  hasValidGeometry,
  checkOrderOdds,
  ODDS_WARN_GAP_PP,
  type OddsCheckParams,
} from "./oddsWarning";
import { verdict, type OddsResult } from "./timeMachine.server";

/** Build a minimal OddsResult from decisive outcome counts at 1R. */
function makeResult(target: number, stop: number): OddsResult {
  const replays = target + stop;
  return {
    symbol: "BTCUSDT",
    side: "long",
    timeframe: "5m",
    entry: 100,
    stop: 98,
    target: 102,
    risk_pct: 2,
    reward_r: 1,
    days_used: 30,
    lookback_days: 30,
    horizon_hours: 12,
    replays,
    seed: 1,
    outcomes: {
      target,
      stop,
      neither: 0,
      target_pct: (100 * target) / replays,
      stop_pct: (100 * stop) / replays,
      neither_pct: 0,
      green_pct: (100 * target) / replays,
    },
    price_band: { p5: 98, median: 100, p95: 102 },
    avg_r: 0,
    verdict: verdict(target, stop, 1),
    history: { days: 30, target: 8, stop: 15, neither: 7 },
  };
}

describe("oddsWarningForResult", () => {
  it("warns when odds lean strongly toward the stop", () => {
    const w = oddsWarningForResult(makeResult(10, 90)); // gap -40pp
    expect(w).not.toBeNull();
    expect(w).toContain("BTCUSDT");
    expect(w).toContain("Strongly toward the stop");
    expect(w).toContain("Executing anyway");
    expect(w).toContain("10.0%");
  });

  it("stays quiet for a coin flip or better", () => {
    expect(oddsWarningForResult(makeResult(50, 50))).toBeNull();
    expect(oddsWarningForResult(makeResult(80, 20))).toBeNull();
  });

  it("warns exactly at the threshold boundary", () => {
    // share 35% vs breakeven 50% → gap exactly -15pp
    const r = makeResult(35, 65);
    expect(r.verdict.gapPp).toBeCloseTo(ODDS_WARN_GAP_PP, 6);
    expect(oddsWarningForResult(r)).not.toBeNull();
  });

  it("stays quiet one point above the threshold", () => {
    const r = makeResult(36, 64); // gap -14pp
    expect(oddsWarningForResult(r)).toBeNull();
  });
});

describe("hasValidGeometry", () => {
  const base: OddsCheckParams = { symbol: "BTCUSDT", side: "long", entry: 100, stop: 98, target: 102 };

  it("accepts a well-formed long and short", () => {
    expect(hasValidGeometry(base)).toBe(true);
    expect(hasValidGeometry({ ...base, side: "short", stop: 102, target: 98 })).toBe(true);
  });

  it("rejects backwards geometry", () => {
    expect(hasValidGeometry({ ...base, side: "long", stop: 102, target: 98 })).toBe(false);
    expect(hasValidGeometry({ ...base, side: "short", stop: 98, target: 102 })).toBe(false);
    expect(hasValidGeometry({ ...base, side: "flat" })).toBe(false);
  });

  it("rejects missing or non-positive prices (e.g. market orders)", () => {
    expect(hasValidGeometry({ ...base, entry: null })).toBe(false);
    expect(hasValidGeometry({ ...base, stop: null })).toBe(false);
    expect(hasValidGeometry({ ...base, target: null })).toBe(false);
    expect(hasValidGeometry({ ...base, entry: 0 })).toBe(false);
    expect(hasValidGeometry({ ...base, stop: -5 })).toBe(false);
  });
});

describe("checkOrderOdds", () => {
  it("resolves null immediately for unusable inputs (no network)", async () => {
    await expect(
      checkOrderOdds({ symbol: "BTCUSDT", side: "long", entry: null, stop: 98, target: 102 }),
    ).resolves.toBeNull();
    await expect(
      checkOrderOdds({ symbol: "BTCUSDT", side: "long", entry: 100, stop: 102, target: 98 }),
    ).resolves.toBeNull();
  });
});
