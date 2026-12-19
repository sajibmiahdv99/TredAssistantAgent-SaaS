// Pure helpers for price alerts — framework-free and trivially testable.

export type AlertDirection = "above" | "below";

/** Normalize a user-typed symbol: " btcusdt " → "BTCUSDT". */
export function normalizeAlertSymbol(raw: string): string {
  return raw.trim().toUpperCase();
}

/** Binance spot-style symbols only (same scope as backtesting): BTCUSDT etc. */
export function isValidAlertSymbol(symbol: string): boolean {
  return /^[A-Z0-9]{2,20}$/.test(symbol);
}

/** An "above" alert fires at or above its price; "below" at or below. */
export function shouldTrigger(
  direction: AlertDirection,
  alertPrice: number,
  markPrice: number,
): boolean {
  if (!(alertPrice > 0) || !(markPrice > 0)) return false;
  return direction === "above" ? markPrice >= alertPrice : markPrice <= alertPrice;
}

/** Only a triggered alert can be re-armed; active/cancelled stay untouched. */
export function canRearm(alert: { status: string }): boolean {
  return alert.status === "triggered";
}

export function formatAlertMessage(input: {
  symbol: string;
  direction: AlertDirection;
  price: number;
  mark: number;
  note?: string | null;
}): { title: string; body: string } {
  const arrow = input.direction === "above" ? "↑" : "↓";
  const title = `Price alert: ${input.symbol} ${arrow} ${input.price}`;
  const cmp = input.direction === "above" ? "at or above" : "at or below";
  const note = input.note?.trim() ? ` Note: ${input.note.trim()}` : "";
  const body = `${input.symbol} is now ${input.mark} — ${cmp} your alert price ${input.price}.${note}`;
  return { title, body };
}
