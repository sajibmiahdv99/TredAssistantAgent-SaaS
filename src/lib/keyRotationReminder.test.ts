import { describe, expect, it } from "vitest";
import {
  KEY_REMINDER_EVENT,
  KEY_ROTATION_AFTER_DAYS,
  oldestKeyAgeDays,
  needsRotation,
  isReminderDue,
  buildKeyReminderMessage,
} from "./keyRotationReminder";

const NOW = new Date("2026-12-19T12:00:00Z");
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 86_400_000).toISOString();

describe("oldestKeyAgeDays", () => {
  it("returns the age of the oldest account", () => {
    const accounts = [{ updated_at: daysAgo(10) }, { updated_at: daysAgo(120) }, { updated_at: daysAgo(45) }];
    expect(oldestKeyAgeDays(accounts, NOW)).toBe(120);
  });

  it("skips unreadable timestamps and handles empty input", () => {
    expect(oldestKeyAgeDays([{ updated_at: "garbage" }, { updated_at: daysAgo(30) }], NOW)).toBe(30);
    expect(oldestKeyAgeDays([], NOW)).toBeNull();
    expect(oldestKeyAgeDays([{ updated_at: "nope" }], NOW)).toBeNull();
  });
});

describe("needsRotation", () => {
  it("triggers at the threshold and not before", () => {
    expect(needsRotation(KEY_ROTATION_AFTER_DAYS - 1)).toBe(false);
    expect(needsRotation(KEY_ROTATION_AFTER_DAYS)).toBe(true);
    expect(needsRotation(365)).toBe(true);
    expect(needsRotation(null)).toBe(false);
  });
});

describe("isReminderDue", () => {
  it("is due without a prior reminder or on a malformed one", () => {
    expect(isReminderDue(NOW, null)).toBe(true);
    expect(isReminderDue(NOW, "garbage")).toBe(true);
  });

  it("respects the rolling cooldown", () => {
    expect(isReminderDue(NOW, daysAgo(29))).toBe(false);
    expect(isReminderDue(NOW, daysAgo(30))).toBe(true);
    expect(isReminderDue(NOW, daysAgo(90))).toBe(true);
  });
});

describe("buildKeyReminderMessage", () => {
  it("mentions the age and the rotation guidance", () => {
    const msg = buildKeyReminderMessage({ ageDays: 120, accounts: 2 });
    expect(msg.title).toContain("rotate");
    expect(msg.body).toContain("120 days old");
    expect(msg.body).toContain("90 days");
    expect(msg.body).toContain("withdrawal");
  });
});

describe("constants", () => {
  it("uses a dedicated event type", () => {
    expect(KEY_REMINDER_EVENT).toBe("security_reminder");
  });
});
