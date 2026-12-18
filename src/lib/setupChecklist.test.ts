import { describe, it, expect } from "vitest";
import { computeSetupSteps } from "./setupChecklist";

const empty = {
  exchanges: 0,
  telegramActive: false,
  signalSources: 0,
  hasRiskSettings: false,
  backtests: 0,
};

describe("computeSetupSteps", () => {
  it("starts with nothing done for a fresh account", () => {
    const r = computeSetupSteps(empty);
    expect(r.done).toBe(0);
    expect(r.total).toBe(5);
    expect(r.allDone).toBe(false);
    expect(r.steps.every((s) => !s.done)).toBe(true);
  });

  it("marks each step independently", () => {
    const r = computeSetupSteps({ ...empty, exchanges: 1, signalSources: 3 });
    const byId = Object.fromEntries(r.steps.map((s) => [s.id, s.done]));
    expect(byId.exchange).toBe(true);
    expect(byId.source).toBe(true);
    expect(byId.telegram).toBe(false);
    expect(byId.risk).toBe(false);
    expect(byId.verify).toBe(false);
    expect(r.done).toBe(2);
  });

  it("is all done only when every step is done", () => {
    const almost = computeSetupSteps({
      exchanges: 1,
      telegramActive: true,
      signalSources: 1,
      hasRiskSettings: true,
      backtests: 0,
    });
    expect(almost.allDone).toBe(false);
    const full = computeSetupSteps({
      exchanges: 1,
      telegramActive: true,
      signalSources: 1,
      hasRiskSettings: true,
      backtests: 2,
    });
    expect(full.allDone).toBe(true);
    expect(full.done).toBe(5);
  });

  it("points every step at an in-app page", () => {
    const r = computeSetupSteps(empty);
    for (const s of r.steps) {
      expect(s.href).toMatch(/^\/app\//);
      expect(s.label.length).toBeGreaterThan(0);
      expect(s.hint.length).toBeGreaterThan(0);
    }
  });

  it("keeps a stable step order", () => {
    const r = computeSetupSteps(empty);
    expect(r.steps.map((s) => s.id)).toEqual([
      "exchange",
      "telegram",
      "source",
      "risk",
      "verify",
    ]);
  });
});
