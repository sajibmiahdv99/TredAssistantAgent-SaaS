// Trailing stop engine — pure state transitions shared by the order pipeline
// (auto-activation from the user's `trailing_sl_enabled` preference) and the
// monitor-positions cron hook (watermark ratchet + stop-out labeling).
// No I/O in this module; behavior is locked down by trailingStop.test.ts.

export function isLongSide(side: string): boolean {
  const s = side.toUpperCase();
  return s === "BUY" || s === "LONG";
}

// Distance between planned entry and initial stop-loss. When a user enables
// trailing in preferences, the signal's own risk width becomes the trail
// width — we never invent a distance the signal did not imply.
export function deriveTrailDistance(
  entry: number | null | undefined,
  stopLoss: number | null | undefined,
): number | null {
  if (entry == null || stopLoss == null) return null;
  const e = Number(entry);
  const sl = Number(stopLoss);
  if (!Number.isFinite(e) || !Number.isFinite(sl) || e <= 0 || sl <= 0) return null;
  const d = Math.abs(e - sl);
  return d > 0 ? d : null;
}

// Order-insert fields for auto-activation. Trailing activates only when the
// preference is on AND a positive distance is derivable from entry/SL;
// otherwise the order stays a plain stop-loss order.
export function trailingActivation(params: {
  enabled: boolean | null | undefined;
  entry: number | null | undefined;
  stopLoss: number | null | undefined;
}): { trailing_stop_active: boolean; trailing_stop_distance: number | null } {
  const distance = params.enabled ? deriveTrailDistance(params.entry, params.stopLoss) : null;
  if (distance == null) {
    return { trailing_stop_active: false, trailing_stop_distance: null };
  }
  return { trailing_stop_active: true, trailing_stop_distance: distance };
}

export type TrailingState = {
  watermark: number | null;
  stopLoss: number | null;
  changed: boolean;
};

// One ratchet step: raise (long) / lower (short) the watermark when price
// prints a new favorable extreme, then pull the stop-loss to
// watermark ∓ distance. The stop only ever moves toward profit — a worse
// candidate or an unfavorable price leaves state untouched.
export function nextTrailingState(params: {
  side: string;
  price: number;
  distance: number;
  watermark: number | null;
  stopLoss: number | null;
}): TrailingState {
  const { side, price, distance } = params;
  const long = isLongSide(side);
  let watermark = params.watermark;
  let stopLoss = params.stopLoss;
  let changed = false;

  if (long) {
    if (watermark == null || price > watermark) {
      watermark = price;
      changed = true;
    }
    if (watermark != null) {
      const candidate = watermark - distance;
      if (stopLoss == null || candidate > stopLoss) {
        stopLoss = candidate;
        changed = true;
      }
    }
  } else {
    if (watermark == null || price < watermark) {
      watermark = price;
      changed = true;
    }
    if (watermark != null) {
      const candidate = watermark + distance;
      if (stopLoss == null || candidate < stopLoss) {
        stopLoss = candidate;
        changed = true;
      }
    }
  }

  return { watermark, stopLoss, changed };
}

// A stop-loss close counts as a trailing stop-out only after the engine has
// ratcheted at least once (watermark set). A first-pass SL hit on a trailing
// order — before any ratchet — is still a plain stop-loss exit.
export function isTrailingStopOut(params: {
  hit: "tp" | "sl";
  trailingActive: boolean;
  watermark: number | null;
}): boolean {
  return params.hit === "sl" && params.trailingActive && params.watermark != null;
}
