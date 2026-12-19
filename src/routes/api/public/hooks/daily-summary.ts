// Cron hook: once per UTC day per user, folds the last 24h of notifications
// into a single digest notification (delivered by dispatch-notifications).
// Users with a quiet day get no digest — nothing to report, nothing sent.
// Also sends exchange key-rotation reminders (90d key age, 30d cooldown);
// those are independent of digest activity, so they run even on quiet days.
// Auth: requires CRON_SECRET in `x-cron-secret` header.
import { createFileRoute } from "@tanstack/react-router";
import {
  SUMMARY_EVENT_TYPE,
  SUMMARY_WINDOW_MS,
  summarizeByType,
  isSummaryDue,
  buildDailySummaryMessage,
} from "@/lib/dailySummary";
import {
  KEY_REMINDER_EVENT,
  oldestKeyAgeDays,
  needsRotation,
  isReminderDue,
  buildKeyReminderMessage,
} from "@/lib/keyRotationReminder";

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let m = 0;
  for (let i = 0; i < a.length; i++) m |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return m === 0;
}

const ROW_LIMIT = 1_000;

export const Route = createFileRoute("/api/public/hooks/daily-summary")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const expected = process.env.CRON_SECRET ?? "";
        const provided = request.headers.get("x-cron-secret") ?? "";
        if (!expected || !provided || !safeEqual(provided, expected)) {
          return new Response(JSON.stringify({ error: "unauthorized" }), {
            status: 401,
            headers: { "Content-Type": "application/json" },
          });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const now = new Date();
        const windowStart = new Date(now.getTime() - SUMMARY_WINDOW_MS).toISOString();

        // 1) Raw material: last-24h notifications, digests excluded so a
        // summary never counts itself.
        const { data: recent, error } = await supabaseAdmin
          .from("notifications")
          .select("user_id, event_type")
          .gte("created_at", windowStart)
          .neq("event_type", SUMMARY_EVENT_TYPE)
          .limit(ROW_LIMIT);
        if (error) {
          return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }

        const byUser = new Map<string, { event_type: string }[]>();
        for (const r of recent ?? []) {
          const list = byUser.get(r.user_id) ?? [];
          list.push({ event_type: r.event_type });
          byUser.set(r.user_id, list);
        }
        // No early return on a quiet day: the digest loop below simply sends
        // nothing, and the key-rotation check still gets to run.

        // 2) Latest digest per user (rows arrive newest-first, so the first
        // sighting of a user is their most recent digest).
        const { data: digests, error: dErr } = await supabaseAdmin
          .from("notifications")
          .select("user_id, created_at")
          .eq("event_type", SUMMARY_EVENT_TYPE)
          .order("created_at", { ascending: false })
          .limit(ROW_LIMIT);
        if (dErr) {
          return new Response(JSON.stringify({ error: dErr.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }
        const latestDigestByUser = new Map<string, string>();
        for (const d of digests ?? []) {
          if (!latestDigestByUser.has(d.user_id)) {
            latestDigestByUser.set(d.user_id, d.created_at);
          }
        }

        // 3) Active price-alert counts for the digest footer.
        const { data: activeAlerts, error: aErr } = await supabaseAdmin
          .from("price_alerts")
          .select("user_id")
          .eq("status", "active")
          .limit(5_000);
        if (aErr) {
          return new Response(JSON.stringify({ error: aErr.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }
        const alertCountByUser = new Map<string, number>();
        for (const a of activeAlerts ?? []) {
          alertCountByUser.set(a.user_id, (alertCountByUser.get(a.user_id) ?? 0) + 1);
        }

        // 4) One digest per user per UTC day.
        const results = { candidates: byUser.size, sent: 0, skipped: 0, failed: 0 };
        for (const [userId, userRows] of byUser) {
          if (!isSummaryDue(now, latestDigestByUser.get(userId) ?? null)) {
            results.skipped++;
            continue;
          }
          const counts = summarizeByType(userRows);
          const msg = buildDailySummaryMessage({
            counts,
            activeAlerts: alertCountByUser.get(userId) ?? 0,
          });
          const { error: nerr } = await supabaseAdmin.from("notifications").insert({
            user_id: userId,
            event_type: SUMMARY_EVENT_TYPE,
            title: msg.title,
            body: msg.body,
            metadata: { source: "daily_summary", window_hours: 24, counts },
          });
          if (nerr) results.failed++;
          else results.sent++;
        }

        // 5) Exchange key-rotation reminders. 90d+ since the account row was
        // last updated → nudge; at most one reminder per user per 30 days.
        const { data: keyAccounts, error: kErr } = await supabaseAdmin
          .from("exchange_accounts")
          .select("user_id, updated_at")
          .eq("status", "active")
          .limit(5_000);
        if (kErr) {
          return new Response(JSON.stringify({ error: kErr.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }
        const keysByUser = new Map<string, { updated_at: string }[]>();
        for (const a of keyAccounts ?? []) {
          const list = keysByUser.get(a.user_id) ?? [];
          list.push({ updated_at: a.updated_at });
          keysByUser.set(a.user_id, list);
        }

        const { data: pastReminders, error: rErr } = await supabaseAdmin
          .from("notifications")
          .select("user_id, created_at")
          .eq("event_type", KEY_REMINDER_EVENT)
          .order("created_at", { ascending: false })
          .limit(ROW_LIMIT);
        if (rErr) {
          return new Response(JSON.stringify({ error: rErr.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }
        const lastReminderByUser = new Map<string, string>();
        for (const r of pastReminders ?? []) {
          if (!lastReminderByUser.has(r.user_id)) {
            lastReminderByUser.set(r.user_id, r.created_at);
          }
        }

        const reminders = { candidates: 0, sent: 0, skipped: 0, failed: 0 };
        for (const [userId, accounts] of keysByUser) {
          const ageDays = oldestKeyAgeDays(accounts, now);
          if (!needsRotation(ageDays)) continue;
          reminders.candidates++;
          if (!isReminderDue(now, lastReminderByUser.get(userId) ?? null)) {
            reminders.skipped++;
            continue;
          }
          const msg = buildKeyReminderMessage({ ageDays: ageDays!, accounts: accounts.length });
          const { error: nerr } = await supabaseAdmin.from("notifications").insert({
            user_id: userId,
            event_type: KEY_REMINDER_EVENT,
            title: msg.title,
            body: msg.body,
            metadata: { source: "key_rotation_reminder", oldest_key_age_days: ageDays },
          });
          if (nerr) reminders.failed++;
          else reminders.sent++;
        }

        return new Response(JSON.stringify({ ok: true, ...results, reminders }), {
          headers: { "Content-Type": "application/json" },
        });
      },
    },
  },
});
