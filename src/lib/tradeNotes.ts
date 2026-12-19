// Trade journal notes: pure helpers for the trade-notes feature. One note
// per order; an empty/whitespace note means "no note" (the row is deleted).

export const TRADE_NOTE_MAX_LEN = 2_000;

/** Trim and cap a note to the stored length. */
export function normalizeNote(input: string): string {
  return input.trim().slice(0, TRADE_NOTE_MAX_LEN);
}

/** null when the normalized note is empty — the caller deletes instead. */
export function noteOrNull(input: string): string | null {
  const n = normalizeNote(input);
  return n.length > 0 ? n : null;
}

/** Lookup map for the history table: order_id → note text. */
export function notesByOrderId(
  rows: { order_id: string; note: string }[],
): Map<string, string> {
  const map = new Map<string, string>();
  for (const r of rows) map.set(r.order_id, r.note);
  return map;
}

/** Short preview for the table cell; full text stays in the dialog. */
export function notePreview(note: string, max = 60): string {
  const n = note.trim();
  return n.length <= max ? n : `${n.slice(0, max - 1)}…`;
}
