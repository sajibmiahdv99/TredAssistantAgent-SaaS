import { describe, it, expect } from "vitest";
import { buildFillNotification } from "./fillNotification";

describe("buildFillNotification", () => {
  it("describes a long fill with leverage", () => {
    const n = buildFillNotification({
      symbol: "BTCUSDT",
      side: "buy",
      quantity: 0.002,
      filled_quantity: 0.002,
      fill_price: 65000,
      price: 64900,
      leverage: 10,
    });
    expect(n.title).toBe("Order filled: BTCUSDT long 0.002 @ 65000");
    expect(n.body).toContain("Leverage 10x");
    expect(n.body).toContain("65000");
  });

  it("maps sell to short", () => {
    const n = buildFillNotification({
      symbol: "ETHUSDT",
      side: "sell",
      quantity: 0.5,
      filled_quantity: null,
      fill_price: null,
      price: 3200,
      leverage: 1,
    });
    expect(n.title).toBe("Order filled: ETHUSDT short 0.5 @ 3200");
    expect(n.body).not.toContain("Leverage");
  });

  it("prefers filled_quantity and fill_price over the order fields", () => {
    const n = buildFillNotification({
      symbol: "SOLUSDT",
      side: "buy",
      quantity: 10,
      filled_quantity: 8,
      fill_price: 150,
      price: 149,
      leverage: null,
    });
    expect(n.title).toBe("Order filled: SOLUSDT long 8 @ 150");
  });

  it("falls back to zeroes instead of NaN when everything is null", () => {
    const n = buildFillNotification({
      symbol: "XRPUSDT",
      side: "buy",
      quantity: null,
      filled_quantity: null,
      fill_price: null,
      price: null,
      leverage: null,
    });
    expect(n.title).toBe("Order filled: XRPUSDT long 0 @ 0");
    expect(n.title).not.toContain("NaN");
    expect(n.body).not.toContain("NaN");
  });
});
