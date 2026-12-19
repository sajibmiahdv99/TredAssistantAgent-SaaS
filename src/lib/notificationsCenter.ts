// Notification center helpers: display labels for event types and
// unread-count math. Pure functions — no I/O, no Supabase.

export type NotificationInboxRow = {
  id: string;
  event_type: string;
  title: string;
  body: string | null;
  read_at: string | null;
  created_at: string;
};

// Human labels for the event types producers currently emit
// (worker/*, monitor-*/sync-*/process-orders hooks). Unknown types get a
// generic label instead of leaking internal names into the UI.
const EVENT_LABELS: Record<string, string> = {
  fill: "Order filled",
  evt_fill: "Order filled",
  paper_filled: "Paper trade filled",
  evt_sl_tp: "Stop/target",
  sl_hit: "Stop-loss hit",
  tp_hit: "Take-profit hit",
  exchange_closed: "Position closed",
  evt_error: "Execution error",
  error: "Execution error",
  evt_invalid_keys: "Exchange keys invalid",
  invalid_keys: "Exchange keys invalid",
  evt_new_signal: "New signal",
  new_signal: "New signal",
  price_alert: "Price alert",
  execution_warning: "Execution warning",
  kill_switch: "Kill switch",
  exchange_cancelled: "Order cancelled",
  exchange_rejected: "Order rejected",
  exchange_recovered_after_error: "Order recovered",
  cancel_failed: "Cancel failed",
  daily_summary: "Daily summary",
};

export function eventLabelFor(eventType: string): string {
  return EVENT_LABELS[eventType] ?? "Notification";
}

export function isUnread(n: { read_at: string | null }): boolean {
  return n.read_at === null;
}

export function unreadCount(rows: { read_at: string | null }[]): number {
  let c = 0;
  for (const r of rows) if (r.read_at === null) c++;
  return c;
}

// Badge text for the nav item — caps at 99 to keep the pill narrow.
export function unreadBadgeText(count: number): string | null {
  if (!Number.isFinite(count) || count <= 0) return null;
  return count > 99 ? "99+" : String(Math.floor(count));
}

// Compact "5m ago" style timestamp. `now` is injectable for tests.
export function timeAgo(iso: string, now: Date = new Date()): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "";
  const diffSec = Math.max(0, Math.floor((now.getTime() - t) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}h ago`;
  const diffD = Math.floor(diffH / 24);
  if (diffD < 30) return `${diffD}d ago`;
  return new Date(iso).toISOString().slice(0, 10);
}
