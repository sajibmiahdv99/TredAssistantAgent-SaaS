import { describe, expect, it } from "vitest";
import {
  SUMMARY_EVENT_TYPE,
  summarizeByType,
  isSummaryDue,
  buildDailySummaryMessage,
} from "./dailySummary";

describe("summarizeByType", () => {
  it("counts rows per event type", () => {
    const counts = summarizeByType([
      { event_type: "fill" },
      { event_type: "fill" },
      { event_type: "price_alert" },
    ]);
    expect(counts).toEqual({ fill: 2, price_alert: 1 });
    expect(summarizeByType([])).toEqual({});
  });
});

describe("isSummaryDue", () => {
  const now = new Date("2026-12-19T12:00:00Z");

  it("is due when never sent or last sent on an earlier UTC day", () => {
    expect(isSummaryDue(now, null)).toBe(true);
    expect(isSummaryDue(now, "2026-12-18T23:59:59Z")).toBe(true);
  });

  it("is not due when already sent today (UTC)", () => {
    expect(isSummaryDue(now, "2026-12-19T00:00:01Z")).toBe(false);
    expect(isSummaryDue(now, "2026-12-19T11:59:00Z")).toBe(false);
  });

  it("recovers to due on a malformed stored timestamp", () => {
    expect(isSummaryDue(now, "garbage")).toBe(true);
  });
});

describe("buildDailySummaryMessage", () => {
  it("aggregates related event types and pluralizes", () => {
    const msg = buildDailySummaryMessage({
      counts: { fill: 2, paper_filled: 1, price_alert: 1, exchange_rejected: 1 },
      activeAlerts: 3,
    });
    expect(msg.title).toBe("Daily summary: 3 fills, 1 alert");
    expect(msg.body).toContain("3 fills");
    expect(msg.body).toContain("1 price alert");
    expect(msg.body).toContain("0 odds warnings");
    expect(msg.body).toContain("1 error/cancel");
    expect(msg.body).toContain("Active price alerts: 3.");
  });

  it("handles an empty window", () => {
    const msg = buildDailySummaryMessage({ counts: {}, activeAlerts: 0 });
    expect(msg.title).toBe("Daily summary: 0 fills, 0 alerts");
    expect(msg.body).toContain("Last 24h");
  });
});

describe("constants", () => {
  it("uses a dedicated event type", () => {
    expect(SUMMARY_EVENT_TYPE).toBe("daily_summary");
  });
});
