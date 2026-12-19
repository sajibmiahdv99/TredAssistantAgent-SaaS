import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { normalizeAlertSymbol, isValidAlertSymbol } from "./priceAlerts";

export const listMyPriceAlerts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("price_alerts")
      .select("id, symbol, direction, price, note, status, triggered_at, triggered_price, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const createPriceAlert = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        symbol: z.string().min(2).max(20),
        direction: z.enum(["above", "below"]),
        price: z.number().positive().max(1e12),
        note: z.string().trim().max(200).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const symbol = normalizeAlertSymbol(data.symbol);
    if (!isValidAlertSymbol(symbol)) {
      throw new Error("Symbol must be like BTCUSDT (Binance spot format)");
    }
    const { data: row, error } = await context.supabase
      .from("price_alerts")
      .insert({
        user_id: context.userId,
        symbol,
        direction: data.direction,
        price: data.price,
        note: data.note?.trim() || null,
        status: "active",
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const deletePriceAlert = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("price_alerts")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const rearmPriceAlert = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    // Guarded flip: only a triggered alert returns to active, so a retry or
    // a race with the checker can never resurrect the wrong state.
    const { data: rows, error } = await context.supabase
      .from("price_alerts")
      .update({ status: "active", triggered_at: null, triggered_price: null })
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .eq("status", "triggered")
      .select("id");
    if (error) throw new Error(error.message);
    if (!rows?.length) throw new Error("Only a triggered alert can be re-armed");
    return { ok: true };
  });
