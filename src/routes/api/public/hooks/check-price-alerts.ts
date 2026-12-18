// Cron hook: evaluates active price alerts against current marks and turns
// triggered rules into notifications (delivered by dispatch-notifications).
// Prices come from Binance's public spot ticker — no user credentials needed.
// Auth: requires CRON_SECRET in `x-cron-secret` header.
import { createFileRoute } from "@tanstack/react-router";
import {
  shouldTrigger,
  formatAlertMessage,
  type AlertDirection,
} from "@/lib/priceAlerts";

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let m = 0;
  for (let i = 0; i < a.length; i++) m |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return m === 0;
}

const BATCH = 200;
const FETCH_TIMEOUT_MS = 5_000;

type AlertRow = {
  id: string;
  user_id: string;
  symbol: string;
  direction: AlertDirection;
  price: number;
  note: string | null;
};

async function fetchSpotPrice(symbol: string): Promise<number | null> {
  try {
    const res = await fetch(
      `https://api.binance.com/api/v3/ticker/price?symbol=${encodeURIComponent(symbol)}`,
      { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) },
    );
    if (!res.ok) return null;
    const body = (await res.json()) as { price?: string };
    const p = Number(body.price);
    return Number.isFinite(p) && p > 0 ? p : null;
  } catch {
    return null;
  }
}

export const Route = createFileRoute("/api/public/hooks/check-price-alerts")({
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

        const { data: alerts, error } = await supabaseAdmin
          .from("price_alerts")
          .select("id, user_id, symbol, direction, price, note")
          .eq("status", "active")
          .order("created_at", { ascending: true })
          .limit(BATCH);
        if (error) {
          return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }

        const rows = (alerts ?? []) as AlertRow[];
        const results = { checked: rows.length, triggered: 0, failed: 0 };

        // One ticker fetch per distinct symbol.
        const symbols = Array.from(new Set(rows.map((r) => r.symbol)));
        const marks = new Map<string, number | null>();
        for (const sym of symbols) {
          marks.set(sym, await fetchSpotPrice(sym));
        }

        for (const a of rows) {
          const mark = marks.get(a.symbol) ?? null;
          const alertPrice = Number(a.price);
          if (mark == null || !shouldTrigger(a.direction, alertPrice, mark)) continue;

          // Flip only if still active — a repeated cron tick must not
          // re-notify a rule another run already triggered.
          const { data: flipped } = await supabaseAdmin
            .from("price_alerts")
            .update({
              status: "triggered",
              triggered_at: new Date().toISOString(),
              triggered_price: mark,
            })
            .eq("id", a.id)
            .eq("status", "active")
            .select("id");
          if (!flipped?.length) continue;

          const msg = formatAlertMessage({
            symbol: a.symbol,
            direction: a.direction,
            price: alertPrice,
            mark,
            note: a.note,
          });
          const { error: nerr } = await supabaseAdmin.from("notifications").insert({
            user_id: a.user_id,
            event_type: "price_alert",
            title: msg.title,
            body: msg.body,
            metadata: { alert_id: a.id, symbol: a.symbol, direction: a.direction, price: alertPrice, mark },
          });
          if (nerr) results.failed++;
          else results.triggered++;
        }

        return new Response(JSON.stringify({ ok: true, ...results }), {
          headers: { "Content-Type": "application/json" },
        });
      },
    },
  },
});
