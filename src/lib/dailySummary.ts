// Daily summary digest: aggregates a user's last-24h notifications into one
// digest row (delivered by dispatch-notifications). Pure helpers — the
// daily-summary hook does the I/O. One digest per user per UTC day.

export const SUMMARY_EVENT_TYPE = "daily_summary";
export const SUMMARY_WINDOW_MS = 24 * 60 * 60 * 1000;

export function summarizeByType(rows: { event_type: string }[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const r of rows) {
    counts[r.event_type] = (counts[r.event_type] ?? 0) + 1;
  }
  return counts;
}

function utcDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

// Due when the user has no digest yet today (UTC). A malformed stored
// timestamp is treated as "never sent" so delivery recovers instead of
// silently stopping.
export function isSummaryDue(now: Date, lastSummaryAt: string | null): boolean {
  if (!lastSummaryAt) return true;
  const last = new Date(lastSummaryAt);
  if (Number.isNaN(last.getTime())) return true;
  return utcDay(last) < utcDay(now);
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

export function buildDailySummaryMessage(input: {
  counts: Record<string, number>;
  activeAlerts: number;
  windowHours?: number;
}): { title: string; body: string } {
  const c = input.counts;
  const fills = (c["fill"] ?? 0) + (c["paper_filled"] ?? 0);
  const alerts = c["price_alert"] ?? 0;
  const warnings = c["execution_warning"] ?? 0;
  const errors =
    (c["error"] ?? 0) +
    (c["exchange_rejected"] ?? 0) +
    (c["exchange_cancelled"] ?? 0) +
    (c["cancel_failed"] ?? 0);
  const hours = input.windowHours ?? 24;
  const title = `Daily summary: ${plural(fills, "fill")}, ${plural(alerts, "alert")}`;
  const body =
    `Last ${hours}h: ${plural(fills, "fill")}, ${plural(alerts, "price alert")}, ` +
    `${plural(warnings, "odds warning")}, ${plural(errors, "error/cancel")}. ` +
    `Active price alerts: ${input.activeAlerts}.`;
  return { title, body };
}
