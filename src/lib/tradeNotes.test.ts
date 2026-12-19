import { describe, expect, it } from "vitest";
import {
  TRADE_NOTE_MAX_LEN,
  normalizeNote,
  noteOrNull,
  notesByOrderId,
  notePreview,
} from "./tradeNotes";

describe("normalizeNote", () => {
  it("trims whitespace and caps the length", () => {
    expect(normalizeNote("  hello  ")).toBe("hello");
    expect(normalizeNote("x".repeat(TRADE_NOTE_MAX_LEN + 50))).toHaveLength(TRADE_NOTE_MAX_LEN);
  });
});

describe("noteOrNull", () => {
  it("returns null for empty or whitespace-only input", () => {
    expect(noteOrNull("")).toBeNull();
    expect(noteOrNull("   \n  ")).toBeNull();
  });

  it("returns the normalized note otherwise", () => {
    expect(noteOrNull("  good entry  ")).toBe("good entry");
  });
});

describe("notesByOrderId", () => {
  it("maps order ids to notes, last write wins", () => {
    const map = notesByOrderId([
      { order_id: "a", note: "first" },
      { order_id: "b", note: "second" },
      { order_id: "a", note: "updated" },
    ]);
    expect(map.get("a")).toBe("updated");
    expect(map.get("b")).toBe("second");
    expect(map.size).toBe(2);
  });
});

describe("notePreview", () => {
  it("keeps short notes intact and truncates long ones", () => {
    expect(notePreview("short")).toBe("short");
    const long = "y".repeat(100);
    const p = notePreview(long);
    expect(p).toHaveLength(60);
    expect(p.endsWith("…")).toBe(true);
  });
});
