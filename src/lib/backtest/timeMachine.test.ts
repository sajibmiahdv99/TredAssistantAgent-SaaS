import { describe, it, expect } from "vitest";
import {
  mulberry32,
  buildSlotPool,
  runSimulation,
  runHistory,
  verdict,
  pct,
  slotConfigFor,
  SLOT_MS,
  SLOTS_PER_DAY,
  type SlotPool,
} from "./timeMachine.server";
import type { Candle } from "./historicalData.server";

/** Build `days` full UTC days of synthetic 5m bars (sine-ish wiggle), plus a partial today. */
function makeCandles(days: number, day0Start: number, drift = 0): Candle[] {
  const out: Candle[] = [];
  let price = 100;
  for (let d = 0; d < days; d++) {
    for (let s = 0; s < SLOTS_PER_DAY; s++) {
      const t = day0Start + d * 86_400_000 + s * SLOT_MS;
      const wiggle = Math.sin((d * SLOTS_PER_DAY + s) / 7) * 0.4;
      const o = price;
      const c = price + wiggle + drift;
      out.push({ t, o, h: Math.max(o, c) + 0.2, l: Math.min(o, c) - 0.2, c, v: 1 });
      price = c;
    }
  }
  // partial "today": 10 bars
  for (let s = 0; s < 10; s++) {
    const t = day0Start + days * 86_400_000 + s * SLOT_MS;
    out.push({ t, o: price, h: price + 0.2, l: price - 0.2, c: price, v: 1 });
  }
  return out;
}

const DAY0 = Date.UTC(2026, 0, 1); // 2026-01-01T00:00:00Z
const NOW = DAY0 + 12 * 86_400_000 + 3_600_000; // during the partial 13th day

describe("mulberry32", () => {
  it("is deterministic for the same seed", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 100; i++) expect(a()).toBe(b());
  });

  it("differs across seeds and stays in [0,1)", () => {
    const a = mulberry32(1);
    const b = mulberry32(2);
    let same = 0;
    for (let i = 0; i < 100; i++) {
      const x = a();
      const y = b();
      if (x === y) same++;
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
    expect(same).toBe(0);
  });
});

describe("buildSlotPool", () => {
  it("keeps only gap-free full days before today", () => {
    const candles = makeCandles(12, DAY0);
    const pool = buildSlotPool(candles, NOW);
    expect(pool).not.toBeNull();
    expect(pool!.days).toBe(12);
    expect(pool!.ratios).toHaveLength(SLOTS_PER_DAY);
    expect(pool!.ratios[0]).toHaveLength(12);
    expect(pool!.bars).toHaveLength(12 * SLOTS_PER_DAY);
  });

  it("drops a day with missing bars", () => {
    const candles = makeCandles(12, DAY0);
    // remove one bar from day 3 → that day is excluded
    const cut = candles.findIndex((k) => k.t === DAY0 + 3 * 86_400_000 + 100 * SLOT_MS);
    candles.splice(cut, 1);
    const pool = buildSlotPool(candles, NOW);
    expect(pool!.days).toBe(11);
  });

  it("returns null when there are too few full days", () => {
    const pool = buildSlotPool(makeCandles(1, DAY0), DAY0 + 86_400_000 + 1000);
    expect(pool).toBeNull();
  });

  it("stores ratios relative to the previous close", () => {
    const candles = makeCandles(12, DAY0);
    const pool = buildSlotPool(candles, NOW)!;
    // slot 1 of day 2: prev close = slot 0 close of day 2
    const day2Slot0 = candles[SLOTS_PER_DAY];
    const day2Slot1 = candles[SLOTS_PER_DAY + 1];
    expect(pool.ratios[1][1].c).toBeCloseTo(day2Slot1.c / day2Slot0.c, 10);
  });
});

describe("runSimulation", () => {
  const base = {
    entrySlot: 50,
    horizonBars: 24,
    replays: 2000,
    seed: 19,
  };

  it("is deterministic for a fixed seed", () => {
    const pool = buildSlotPool(makeCandles(12, DAY0), NOW)!;
    const a = runSimulation(pool, { ...base, side: "long", entry: 100, stop: 98, target: 104 });
    const b = runSimulation(pool, { ...base, side: "long", entry: 100, stop: 98, target: 104 });
    expect(a).toEqual(b);
  });

  it("counts every replay exactly once", () => {
    const pool = buildSlotPool(makeCandles(12, DAY0), NOW)!;
    const r = runSimulation(pool, { ...base, side: "long", entry: 100, stop: 98, target: 104 });
    expect(r.target + r.stop + r.neither).toBe(base.replays);
    expect(r.finalPrices).toHaveLength(base.replays);
  });

  it("counts the stop first when a bar touches both sides", () => {
    // hand-built pool: every bar spans 95..105 regardless of price
    const ratios = Array.from({ length: SLOTS_PER_DAY }, () => [
      { o: 1, h: 1.1, l: 0.9, c: 1 },
      { o: 1, h: 1.1, l: 0.9, c: 1 },
    ]);
    const bars = Array.from({ length: 2 * SLOTS_PER_DAY }, () => ({
      o: 100,
      h: 110,
      l: 90,
      c: 100,
    }));
    const pool: SlotPool = { days: 2, ratios, bars, firstTs: DAY0 };
    const r = runSimulation(pool, {
      side: "long",
      entry: 100,
      stop: 99,
      target: 101,
      entrySlot: 0,
      horizonBars: 5,
      replays: 50,
      seed: 1,
      window: 0,
    });
    expect(r.stop).toBe(50);
    expect(r.target).toBe(0);
  });

  it("mirrors for a short: stop above, target below", () => {
    const ratios = Array.from({ length: SLOTS_PER_DAY }, () => [
      { o: 1, h: 1.001, l: 0.99, c: 0.995 },
      { o: 1, h: 1.001, l: 0.99, c: 0.995 },
    ]);
    const bars = Array.from({ length: 2 * SLOTS_PER_DAY }, () => ({
      o: 100,
      h: 100.1,
      l: 99,
      c: 99.5,
    }));
    const pool: SlotPool = { days: 2, ratios, bars, firstTs: DAY0 };
    const r = runSimulation(pool, {
      side: "short",
      entry: 100,
      stop: 102,
      target: 98,
      entrySlot: 0,
      horizonBars: 20,
      replays: 100,
      seed: 7,
      window: 0,
    });
    // bars drift down 0.5%/bar and never reach 102 → target (98) hit quickly
    expect(r.target).toBe(100);
    expect(r.stop).toBe(0);
  });

  it("marks green for target-first replays", () => {
    const pool = buildSlotPool(makeCandles(12, DAY0), NOW)!;
    const r = runSimulation(pool, { ...base, side: "long", entry: 100, stop: 90, target: 101 });
    expect(r.green).toBeGreaterThanOrEqual(r.target);
  });
});

describe("runHistory", () => {
  it("replays the same relative plan on past days", () => {
    const pool = buildSlotPool(makeCandles(12, DAY0), NOW)!;
    const h = runHistory(pool, {
      side: "long",
      entry: 100,
      stop: 99,
      target: 102,
      entrySlot: 20,
      horizonBars: 12,
    });
    expect(h.days).toBe(12);
    expect(h.target + h.stop + h.neither).toBe(12);
  });

  it("skips trailing days without a full horizon", () => {
    const pool = buildSlotPool(makeCandles(12, DAY0), NOW)!;
    const h = runHistory(pool, {
      side: "long",
      entry: 100,
      stop: 99,
      target: 102,
      entrySlot: 200,
      horizonBars: 200, // extends past the last day's end for late slots
    });
    expect(h.days).toBeLessThan(12);
    expect(h.target + h.stop + h.neither).toBe(h.days);
  });
});

describe("verdict", () => {
  it("compares the target share with the break-even share", () => {
    // 60 target / 40 stop at 1R → share 60%, breakeven 50% → +10pp lean
    const v = verdict(60, 40, 1);
    expect(v.gapPp).toBeCloseTo(10, 6);
    expect(v.label).toBe("Leans toward the target");
    expect(v.breakevenPct).toBeCloseTo(50, 6);
  });

  it("calls a small gap a coin flip at 1R", () => {
    expect(verdict(51, 49, 1).label).toBe("Close to a coin flip");
    expect(verdict(34, 66, 2).label).toBe("Close to break-even");
  });

  it("handles zero decisive replays", () => {
    expect(verdict(0, 0, 1).label).toBe("No decisive replays");
  });

  it("flags strong leans at ≥15pp", () => {
    expect(verdict(80, 20, 1).label).toBe("Strongly toward the target");
    expect(verdict(10, 90, 1).label).toBe("Strongly toward the stop");
  });
});

describe("pct", () => {
  it("reads percentiles of a sorted array", () => {
    const a = Array.from({ length: 100 }, (_, i) => i + 1);
    expect(pct(a, 0)).toBe(1);
    expect(pct(a, 0.5)).toBe(51);
    expect(pct(a, 0.99)).toBe(100);
  });
});

describe("slotConfigFor", () => {
  it("maps timeframes to slot geometry", () => {
    expect(slotConfigFor("5m")).toEqual({ slotMs: 300_000, slotsPerDay: 288 });
    expect(slotConfigFor("15m")).toEqual({ slotMs: 900_000, slotsPerDay: 96 });
    expect(slotConfigFor("1h")).toEqual({ slotMs: 3_600_000, slotsPerDay: 24 });
  });
});

describe("multi-timeframe pools", () => {
  /** Full UTC days of synthetic bars at an arbitrary slot size. */
  function makeCandlesTf(days: number, day0Start: number, slotMs: number): Candle[] {
    const perDay = 86_400_000 / slotMs;
    const out: Candle[] = [];
    let price = 100;
    for (let d = 0; d < days; d++) {
      for (let s = 0; s < perDay; s++) {
        const t = day0Start + d * 86_400_000 + s * slotMs;
        const wiggle = Math.sin((d * perDay + s) / 7) * 0.4;
        const o = price;
        const c = price + wiggle;
        out.push({ t, o, h: Math.max(o, c) + 0.2, l: Math.min(o, c) - 0.2, c, v: 1 });
        price = c;
      }
    }
    return out;
  }

  it("builds a 15m pool with 96 slots per day", () => {
    const cfg = slotConfigFor("15m");
    const pool = buildSlotPool(makeCandlesTf(12, DAY0, cfg.slotMs), NOW, cfg);
    expect(pool).not.toBeNull();
    expect(pool!.days).toBe(12);
    expect(pool!.ratios).toHaveLength(96);
    expect(pool!.bars).toHaveLength(12 * 96);
  });

  it("rejects 5m-shaped data under a 15m config", () => {
    // 288 bars/day is not a complete 15m day, so no day qualifies.
    const pool = buildSlotPool(makeCandles(12, DAY0), NOW, slotConfigFor("15m"));
    expect(pool).toBeNull();
  });

  it("runs simulations and history on a 1h pool", () => {
    const cfg = slotConfigFor("1h");
    const pool = buildSlotPool(makeCandlesTf(12, DAY0, cfg.slotMs), NOW, cfg)!;
    const sim = runSimulation(
      pool,
      { side: "long", entry: 100, stop: 98, target: 104, entrySlot: 10, horizonBars: 12, replays: 500, seed: 7 },
      cfg,
    );
    expect(sim.target + sim.stop + sim.neither).toBe(500);
    const hist = runHistory(
      pool,
      { side: "long", entry: 100, stop: 98, target: 104, entrySlot: 10, horizonBars: 12 },
      cfg,
    );
    expect(hist.days).toBeGreaterThan(0);
    expect(hist.target + hist.stop + hist.neither).toBe(hist.days);
  });

  it("default config matches the explicit 5m config", () => {
    const candles = makeCandles(12, DAY0);
    const a = buildSlotPool(candles, NOW);
    const b = buildSlotPool(candles, NOW, slotConfigFor("5m"));
    expect(a).toEqual(b);
  });
});
