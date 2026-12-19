import { describe, it, expect } from "vitest";
import {
  normalizeAlertSymbol,
  isValidAlertSymbol,
  shouldTrigger,
  canRearm,
  formatAlertMessage,
} from "./priceAlerts";

describe("normalizeAlertSymbol / isValidAlertSymbol", () => {
  it("trims and uppercases", () => {
    expect(normalizeAlertSymbol(" btcusdt ")).toBe("BTCUSDT");
    expect(isValidAlertSymbol(normalizeAlertSymbol("ethusdt"))).toBe(true);
  });

  it("rejects malformed symbols", () => {
    expect(isValidAlertSymbol("BTC-USDT")).toBe(false);
    expect(isValidAlertSymbol("BTC USDT")).toBe(false);
    expect(isValidAlertSymbol("X")).toBe(false);
    expect(isValidAlertSymbol("A".repeat(21))).toBe(false);
    expect(isValidAlertSymbol("")).toBe(false);
  });
});

describe("shouldTrigger", () => {
  it("fires an above alert at or above the price", () => {
    expect(shouldTrigger("above", 100, 100)).toBe(true);
    expect(shouldTrigger("above", 100, 101)).toBe(true);
    expect(shouldTrigger("above", 100, 99.99)).toBe(false);
  });

  it("fires a below alert at or below the price", () => {
    expect(shouldTrigger("below", 100, 100)).toBe(true);
    expect(shouldTrigger("below", 100, 99)).toBe(true);
    expect(shouldTrigger("below", 100, 100.01)).toBe(false);
  });

  it("never fires on non-positive prices (bad data guard)", () => {
    expect(shouldTrigger("above", 0, 100)).toBe(false);
    expect(shouldTrigger("above", 100, 0)).toBe(false);
    expect(shouldTrigger("below", 100, NaN)).toBe(false);
  });
});

describe("formatAlertMessage", () => {
  it("describes an above trigger with the mark", () => {
    const m = formatAlertMessage({ symbol: "BTCUSDT", direction: "above", price: 70000, mark: 70123 });
    expect(m.title).toBe("Price alert: BTCUSDT ↑ 70000");
    expect(m.body).toContain("70123");
    expect(m.body).toContain("at or above");
  });

  it("includes a trimmed note when present", () => {
    const m = formatAlertMessage({
      symbol: "ETHUSDT",
      direction: "below",
      price: 3000,
      mark: 2995,
      note: "  buy zone  ",
    });
    expect(m.title).toBe("Price alert: ETHUSDT ↓ 3000");
    expect(m.body).toContain("Note: buy zone");
  });

  it("omits the note suffix when empty", () => {
    const m = formatAlertMessage({ symbol: "SOLUSDT", direction: "above", price: 200, mark: 201, note: "  " });
    expect(m.body).not.toContain("Note:");
  });
});

describe("canRearm", () => {
  it("allows re-arming only a triggered alert", () => {
    expect(canRearm({ status: "triggered" })).toBe(true);
    expect(canRearm({ status: "active" })).toBe(false);
    expect(canRearm({ status: "cancelled" })).toBe(false);
  });
});
