// Pre-trade Monte Carlo odds ("time machine") for crypto.
// Algorithm adapted from the MIT-licensed day-trader-skill Time Machine
// (github.com/Jakeschincariol/day-trader-skill, (c) Jake Schincariol).
// Crypto is 24/7, so there are no exchange sessions: instead of pooling bars
// by slot within a NYSE day, we pool by slot within a UTC day (288 × 5m,
// 96 × 15m or 24 × 1h depending on the chosen timeframe).
// Data: existing Binance klines fetcher. Pure TS, worker-safe, no secrets.

import { fetchCandles, type Candle } from "./historicalData.server";

export const SLOT_MS = 5 * 60_000;
export const SLOTS_PER_DAY = 288;
export const MIN_FULL_DAYS = 10;

export type OddsTimeframe = "5m" | "15m" | "1h";
export type SlotConfig = { slotMs: number; slotsPerDay: number };

const DEFAULT_CFG: SlotConfig = { slotMs: SLOT_MS, slotsPerDay: SLOTS_PER_DAY };

/** Slot geometry for a bar timeframe (5m → 288, 15m → 96, 1h → 24 slots/UTC day). */
export function slotConfigFor(tf: OddsTimeframe): SlotConfig {
  const slotMs = tf === "15m" ? 15 * 60_000 : tf === "1h" ? 60 * 60_000 : SLOT_MS;
  return { slotMs, slotsPerDay: 86_400_000 / slotMs };
}

export type Side = "long" | "short";

export type RatioBar = { o: number; h: number; l: number; c: number };

export type SlotPool = {
  days: number; // full UTC days kept
  ratios: RatioBar[][]; // ratios[slot][day] — each OHLC / prev close
  bars: RatioBar[]; // absolute-price bars (h/l/c used) of kept days, flat
  firstTs: number;
};

/** Deterministic PRNG so a seed reproduces a run exactly. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Group candles into UTC days, keep only gap-free full days strictly before
 * today, and build per-slot ratio pools ((o,h,l,c) / previous close).
 */
export function buildSlotPool(
  candles: Candle[],
  nowMs: number,
  cfg: SlotConfig = DEFAULT_CFG,
): SlotPool | null {
  const byDay = new Map<number, Candle[]>();
  for (const k of candles) {
    const day = Math.floor(k.t / 86_400_000);
    const arr = byDay.get(day);
    if (arr) arr.push(k);
    else byDay.set(day, [k]);
  }
  const today = Math.floor(nowMs / 86_400_000);
  const dayKeys = [...byDay.keys()].filter((d) => d < today).sort((a, b) => a - b);

  const full: Candle[][] = [];
  for (const d of dayKeys) {
    const bars = byDay.get(d)!;
    if (bars.length !== cfg.slotsPerDay) continue;
    let ok = true;
    const dayStart = d * 86_400_000;
    for (let i = 0; i < bars.length; i++) {
      if (bars[i].t !== dayStart + i * cfg.slotMs) {
        ok = false;
        break;
      }
    }
    if (ok) full.push(bars);
  }
  if (full.length < 2) return null;

  const ratios: RatioBar[][] = Array.from({ length: cfg.slotsPerDay }, () => []);
  const bars: RatioBar[] = [];
  for (let di = 0; di < full.length; di++) {
    const dayBars = full[di];
    for (let s = 0; s < cfg.slotsPerDay; s++) {
      const prevClose =
        s > 0 ? dayBars[s - 1].c : di > 0 ? full[di - 1][cfg.slotsPerDay - 1].c : dayBars[0].o;
      const b = dayBars[s];
      ratios[s].push({
        o: b.o / prevClose,
        h: b.h / prevClose,
        l: b.l / prevClose,
        c: b.c / prevClose,
      });
      bars.push({ o: b.o, h: b.h, l: b.l, c: b.c });
    }
  }
  return { days: full.length, ratios, bars, firstTs: full[0][0].t };
}

export type SimInput = {
  side: Side;
  entry: number;
  stop: number;
  target: number;
  entrySlot: number; // 0..SLOTS_PER_DAY-1
  horizonBars: number;
  replays: number;
  seed: number;
  window?: number; // slot jitter, default 6 (±30 min)
};

export type SimResult = {
  target: number;
  stop: number;
  neither: number;
  green: number; // target-first OR above entry at horizon (below for short)
  avgR: number;
  finalPrices: number[]; // sorted ascending
};

/** Replay the rest of the "day" forward `replays` times from the entry. */
export function runSimulation(
  pool: SlotPool,
  inp: SimInput,
  cfg: SlotConfig = DEFAULT_CFG,
): SimResult {
  const rng = mulberry32(inp.seed);
  const win = inp.window ?? 6;
  const risk = Math.abs(inp.entry - inp.stop);
  const rewardR = Math.abs(inp.target - inp.entry) / risk;
  let target = 0;
  let stop = 0;
  let neither = 0;
  let green = 0;
  let sumR = 0;
  const finalPrices: number[] = [];

  for (let r = 0; r < inp.replays; r++) {
    let price = inp.entry;
    let outcome: "target" | "stop" | "neither" = "neither";
    for (let i = 1; i <= inp.horizonBars; i++) {
      const base = (inp.entrySlot + i) % cfg.slotsPerDay;
      const jitter = Math.floor(rng() * (2 * win + 1)) - win;
      const slot = (base + jitter + cfg.slotsPerDay) % cfg.slotsPerDay;
      const dayBars = pool.ratios[slot];
      const bar = dayBars[Math.floor(rng() * dayBars.length)];
      const h = price * bar.h;
      const l = price * bar.l;
      // Conservative: if a bar touches both sides, count the stop.
      if (inp.side === "long") {
        if (l <= inp.stop) {
          outcome = "stop";
          price = inp.stop;
          break;
        }
        if (h >= inp.target) {
          outcome = "target";
          price = inp.target;
          break;
        }
      } else {
        if (h >= inp.stop) {
          outcome = "stop";
          price = inp.stop;
          break;
        }
        if (l <= inp.target) {
          outcome = "target";
          price = inp.target;
          break;
        }
      }
      price = price * bar.c;
    }
    if (outcome === "target") {
      target++;
      green++;
      sumR += rewardR;
    } else if (outcome === "stop") {
      stop++;
      sumR -= 1; // a gap through the stop still counts -1R here; a real fill can be worse
    } else {
      neither++;
      const rMultiple =
        inp.side === "long" ? (price - inp.entry) / risk : (inp.entry - price) / risk;
      sumR += rMultiple;
      if ((inp.side === "long" && price > inp.entry) || (inp.side === "short" && price < inp.entry))
        green++;
    }
    finalPrices.push(price);
  }
  finalPrices.sort((a, b) => a - b);
  return { target, stop, neither, green, avgR: sumR / inp.replays, finalPrices };
}

/** Percentile of an ascending-sorted array; q in [0,1]. */
export function pct(sorted: number[], q: number): number {
  if (!sorted.length) return NaN;
  return sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
}

export type Verdict = { label: string; gapPp: number; breakevenPct: number };

/** Compare the target's share of decisive replays with the break-even share. */
export function verdict(target: number, stop: number, rewardR: number): Verdict {
  const breakevenPct = 100 / (1 + rewardR);
  const decided = target + stop;
  if (decided === 0) return { label: "No decisive replays", gapPp: 0, breakevenPct };
  const gapPp = (100 * target) / decided - breakevenPct;
  const abs = Math.abs(gapPp);
  let label: string;
  if (abs < 5) label = rewardR === 1 ? "Close to a coin flip" : "Close to break-even";
  else if (abs < 15) label = gapPp > 0 ? "Leans toward the target" : "Leans toward the stop";
  else label = gapPp > 0 ? "Strongly toward the target" : "Strongly toward the stop";
  return { label, gapPp, breakevenPct };
}

export type HistoryResult = { days: number; target: number; stop: number; neither: number };

/**
 * Re-run the same relative plan (same stop % / target %) from the same UTC
 * time-of-day on every past full day, using the real bars that followed.
 */
export function runHistory(
  pool: SlotPool,
  inp: {
    side: Side;
    entry: number;
    stop: number;
    target: number;
    entrySlot: number;
    horizonBars: number;
  },
  cfg: SlotConfig = DEFAULT_CFG,
): HistoryResult {
  const stopDist = Math.abs(inp.entry - inp.stop) / inp.entry;
  const targetDist = Math.abs(inp.target - inp.entry) / inp.entry;
  const bars = pool.bars;
  let target = 0;
  let stop = 0;
  let neither = 0;
  let used = 0;

  for (let d = 0; d < pool.days; d++) {
    const start = d * cfg.slotsPerDay + inp.entrySlot;
    if (start + inp.horizonBars >= bars.length) continue; // need a full horizon of real bars
    used++;
    const ep = bars[start].c;
    const sl = inp.side === "long" ? ep * (1 - stopDist) : ep * (1 + stopDist);
    const tp = inp.side === "long" ? ep * (1 + targetDist) : ep * (1 - targetDist);
    let outcome: "target" | "stop" | "neither" = "neither";
    for (let i = start + 1; i <= start + inp.horizonBars; i++) {
      const b = bars[i];
      if (inp.side === "long") {
        if (b.l <= sl) {
          outcome = "stop";
          break;
        }
        if (b.h >= tp) {
          outcome = "target";
          break;
        }
      } else {
        if (b.h >= sl) {
          outcome = "stop";
          break;
        }
        if (b.l <= tp) {
          outcome = "target";
          break;
        }
      }
    }
    if (outcome === "target") target++;
    else if (outcome === "stop") stop++;
    else neither++;
  }
  return { days: used, target, stop, neither };
}

export type OddsResult = {
  symbol: string;
  side: Side;
  timeframe: OddsTimeframe;
  entry: number;
  stop: number;
  target: number;
  risk_pct: number;
  reward_r: number;
  days_used: number;
  lookback_days: number;
  horizon_hours: number;
  replays: number;
  seed: number;
  outcomes: {
    target: number;
    stop: number;
    neither: number;
    target_pct: number;
    stop_pct: number;
    neither_pct: number;
    green_pct: number;
  };
  price_band: { p5: number; median: number; p95: number };
  avg_r: number;
  verdict: Verdict;
  history: HistoryResult;
};

/** Fetch history, build the pool, and run replays + the past-day check. */
export async function simulateOdds(args: {
  symbol: string;
  side: Side;
  entry: number;
  stop: number;
  target: number;
  lookbackDays: number;
  horizonHours: number;
  replays: number;
  seed?: number;
  timeframe?: OddsTimeframe;
}): Promise<OddsResult> {
  const tf = args.timeframe ?? "5m";
  const cfg = slotConfigFor(tf);
  // Round to the slot boundary so repeated checks within a window share
  // the klines cache instead of refetching ~13k bars every call.
  const now = Math.floor(Date.now() / cfg.slotMs) * cfg.slotMs;
  const from = now - args.lookbackDays * 86_400_000;
  const candles = await fetchCandles(args.symbol, tf, from, now);
  const pool = buildSlotPool(candles, now, cfg);
  if (!pool || pool.days < MIN_FULL_DAYS) {
    throw new Error(
      `Not enough history for ${args.symbol}: need at least ${MIN_FULL_DAYS} full days of ${tf} bars, got ${pool?.days ?? 0}.`,
    );
  }

  const seed = args.seed ?? Math.floor(Math.random() * 2 ** 31);
  const entrySlot = Math.floor((now % 86_400_000) / cfg.slotMs);
  const horizonBars = Math.max(1, Math.round((args.horizonHours * 3_600_000) / cfg.slotMs));

  const sim = runSimulation(
    pool,
    {
      side: args.side,
      entry: args.entry,
      stop: args.stop,
      target: args.target,
      entrySlot,
      horizonBars,
      replays: args.replays,
      seed,
    },
    cfg,
  );
  const history = runHistory(
    pool,
    {
      side: args.side,
      entry: args.entry,
      stop: args.stop,
      target: args.target,
      entrySlot,
      horizonBars,
    },
    cfg,
  );

  const risk = Math.abs(args.entry - args.stop);
  const rewardR = Math.abs(args.target - args.entry) / risk;
  const v = verdict(sim.target, sim.stop, rewardR);

  return {
    symbol: args.symbol,
    side: args.side,
    timeframe: tf,
    entry: args.entry,
    stop: args.stop,
    target: args.target,
    risk_pct: (100 * risk) / args.entry,
    reward_r: rewardR,
    days_used: pool.days,
    lookback_days: args.lookbackDays,
    horizon_hours: args.horizonHours,
    replays: args.replays,
    seed,
    outcomes: {
      target: sim.target,
      stop: sim.stop,
      neither: sim.neither,
      target_pct: (100 * sim.target) / args.replays,
      stop_pct: (100 * sim.stop) / args.replays,
      neither_pct: (100 * sim.neither) / args.replays,
      green_pct: (100 * sim.green) / args.replays,
    },
    price_band: {
      p5: pct(sim.finalPrices, 0.05),
      median: pct(sim.finalPrices, 0.5),
      p95: pct(sim.finalPrices, 0.95),
    },
    avg_r: sim.avgR,
    verdict: v,
    history,
  };
}
