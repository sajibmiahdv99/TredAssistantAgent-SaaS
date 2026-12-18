import { describe, expect, it } from "vitest";
import {
  eventLabelFor,
  isUnread,
  unreadCount,
  unreadBadgeText,
  timeAgo,
} from "./notificationsCenter";

describe("eventLabelFor", () => {
  it("maps known event types to human labels", () => {
    expect(eventLabelFor("fill")).toBe("Order filled");
    expect(eventLabelFor("price_alert")).toBe("Price alert");
    expect(eventLabelFor("execution_warning")).toBe("Execution warning");
    expect(eventLabelFor("daily_summary")).toBe("Daily summary");
  });

  it("falls back to a generic label for unknown types", () => {
    expect(eventLabelFor("some_future_event")).toBe("Notification");
    expect(eventLabelFor("")).toBe("Notification");
  });
});

describe("unread helpers", () => {
  it("isUnread is true only when read_at is null", () => {
    expect(isUnread({ read_at: null })).toBe(true);
    expect(isUnread({ read_at: "2026-12-19T00:00:00Z" })).toBe(false);
  });

  it("unreadCount counts only null read_at rows", () => {
    const rows = [
      { read_at: null },
      { read_at: "2026-12-19T00:00:00Z" },
      { read_at: null },
      { read_at: null },
    ];
    expect(unreadCount(rows)).toBe(3);
    expect(unreadCount([])).toBe(0);
  });
});

describe("unreadBadgeText", () => {
  it("hides the badge at zero or invalid counts", () => {
    expect(unreadBadgeText(0)).toBeNull();
    expect(unreadBadgeText(-3)).toBeNull();
    expect(unreadBadgeText(Number.NaN)).toBeNull();
  });

  it("shows the count and caps at 99+", () => {
    expect(unreadBadgeText(1)).toBe("1");
    expect(unreadBadgeText(99)).toBe("99");
    expect(unreadBadgeText(100)).toBe("99+");
    expect(unreadBadgeText(10_000)).toBe("99+");
  });
});

describe("timeAgo", () => {
  const now = new Date("2026-12-19T12:00:00Z");

  it("formats seconds, minutes, hours, days", () => {
    expect(timeAgo("2026-12-19T11:59:30Z", now)).toBe("30s ago");
    expect(timeAgo("2026-12-19T11:45:00Z", now)).toBe("15m ago");
    expect(timeAgo("2026-12-19T06:00:00Z", now)).toBe("6h ago");
    expect(timeAgo("2026-12-14T12:00:00Z", now)).toBe("5d ago");
  });

  it("falls back to a date for old rows and empty for invalid input", () => {
    expect(timeAgo("2026-01-05T12:00:00Z", now)).toBe("2026-01-05");
    expect(timeAgo("not-a-date", now)).toBe("");
  });
});
