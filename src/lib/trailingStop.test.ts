import { describe, expect, it } from "vitest";
import {
  deriveTrailDistance,
  isLongSide,
  isTrailingStopOut,
  nextTrailingState,
  trailingActivation,
} from "./trailingStop";

describe("isLongSide", () => {
  it("treats BUY/LONG (any case) as long", () => {
    expect(isLongSide("BUY")).toBe(true);
    expect(isLongSide("long")).toBe(true);
    expect(isLongSide("Long")).toBe(true);
  });
  it("treats SELL/SHORT as short", () => {
    expect(isLongSide("SELL")).toBe(false);
    expect(isLongSide("short")).toBe(false);
  });
});

describe("deriveTrailDistance", () => {
  it("returns entry - SL for a long", () => {
    expect(deriveTrailDistance(100, 95)).toBe(5);
  });
  it("returns SL - entry for a short", () => {
    expect(deriveTrailDistance(100, 105)).toBe(5);
  });
  it("handles fractional crypto prices", () => {
    expect(deriveTrailDistance(0.5, 0.45)).toBeCloseTo(0.05, 10);
  });
  it("returns null when entry or SL is missing", () => {
    expect(deriveTrailDistance(null, 95)).toBeNull();
    expect(deriveTrailDistance(100, null)).toBeNull();
    expect(deriveTrailDistance(undefined, undefined)).toBeNull();
  });
  it("returns null for non-positive or non-finite inputs", () => {
    expect(deriveTrailDistance(0, 95)).toBeNull();
    expect(deriveTrailDistance(100, -5)).toBeNull();
    expect(deriveTrailDistance(Number.NaN, 95)).toBeNull();
    expect(deriveTrailDistance(100, Number.POSITIVE_INFINITY)).toBeNull();
  });
  it("returns null when entry equals SL (zero width)", () => {
    expect(deriveTrailDistance(100, 100)).toBeNull();
  });
});

describe("trailingActivation", () => {
  it("activates with derived distance when enabled and SL present", () => {
    expect(trailingActivation({ enabled: true, entry: 100, stopLoss: 95 })).toEqual({
      trailing_stop_active: true,
      trailing_stop_distance: 5,
    });
  });
  it("stays inactive when preference is off", () => {
    expect(trailingActivation({ enabled: false, entry: 100, stopLoss: 95 })).toEqual({
      trailing_stop_active: false,
      trailing_stop_distance: null,
    });
    expect(trailingActivation({ enabled: null, entry: 100, stopLoss: 95 })).toEqual({
      trailing_stop_active: false,
      trailing_stop_distance: null,
    });
  });
  it("stays inactive when the signal has no SL to derive from", () => {
    expect(trailingActivation({ enabled: true, entry: 100, stopLoss: null })).toEqual({
      trailing_stop_active: false,
      trailing_stop_distance: null,
    });
  });
});

describe("nextTrailingState (long)", () => {
  it("first pass seeds watermark and pulls SL to price - distance", () => {
    const r = nextTrailingState({
      side: "long",
      price: 110,
      distance: 5,
      watermark: null,
      stopLoss: 95,
    });
    expect(r).toEqual({ watermark: 110, stopLoss: 105, changed: true });
  });
  it("new high raises both watermark and stop", () => {
    const r = nextTrailingState({
      side: "long",
      price: 120,
      distance: 5,
      watermark: 110,
      stopLoss: 105,
    });
    expect(r).toEqual({ watermark: 120, stopLoss: 115, changed: true });
  });
  it("price below watermark changes nothing", () => {
    const r = nextTrailingState({
      side: "long",
      price: 108,
      distance: 5,
      watermark: 110,
      stopLoss: 105,
    });
    expect(r).toEqual({ watermark: 110, stopLoss: 105, changed: false });
  });
  it("stop never moves down even if candidate is lower", () => {
    // watermark seeded low (e.g. first tick right after entry) but the
    // existing SL is already tighter — must not loosen it.
    const r = nextTrailingState({
      side: "long",
      price: 100,
      distance: 10,
      watermark: null,
      stopLoss: 95,
    });
    expect(r.watermark).toBe(100);
    expect(r.stopLoss).toBe(95);
    expect(r.changed).toBe(true); // watermark still seeded
  });
  it("seeds a stop when none exists yet", () => {
    const r = nextTrailingState({
      side: "long",
      price: 100,
      distance: 5,
      watermark: null,
      stopLoss: null,
    });
    expect(r).toEqual({ watermark: 100, stopLoss: 95, changed: true });
  });
});

describe("nextTrailingState (short)", () => {
  it("first pass seeds watermark and pulls SL to price + distance", () => {
    const r = nextTrailingState({
      side: "short",
      price: 90,
      distance: 5,
      watermark: null,
      stopLoss: 105,
    });
    expect(r).toEqual({ watermark: 90, stopLoss: 95, changed: true });
  });
  it("new low lowers both watermark and stop", () => {
    const r = nextTrailingState({
      side: "short",
      price: 80,
      distance: 5,
      watermark: 90,
      stopLoss: 95,
    });
    expect(r).toEqual({ watermark: 80, stopLoss: 85, changed: true });
  });
  it("price above watermark changes nothing", () => {
    const r = nextTrailingState({
      side: "short",
      price: 92,
      distance: 5,
      watermark: 90,
      stopLoss: 95,
    });
    expect(r).toEqual({ watermark: 90, stopLoss: 95, changed: false });
  });
  it("stop never moves up (looser) for a short", () => {
    const r = nextTrailingState({
      side: "short",
      price: 100,
      distance: 10,
      watermark: null,
      stopLoss: 105,
    });
    expect(r.watermark).toBe(100);
    expect(r.stopLoss).toBe(105);
    expect(r.changed).toBe(true);
  });
});

describe("isTrailingStopOut", () => {
  it("labels an SL close on a ratcheted trailing order as trailing stop-out", () => {
    expect(isTrailingStopOut({ hit: "sl", trailingActive: true, watermark: 110 })).toBe(true);
  });
  it("first-pass SL hit (no watermark yet) is a plain stop-loss", () => {
    expect(isTrailingStopOut({ hit: "sl", trailingActive: true, watermark: null })).toBe(false);
  });
  it("SL hit without trailing is a plain stop-loss", () => {
    expect(isTrailingStopOut({ hit: "sl", trailingActive: false, watermark: 110 })).toBe(false);
  });
  it("TP hits are never trailing stop-outs", () => {
    expect(isTrailingStopOut({ hit: "tp", trailingActive: true, watermark: 110 })).toBe(false);
  });
});
