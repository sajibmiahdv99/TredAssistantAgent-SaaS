import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { TRADE_NOTE_MAX_LEN, noteOrNull } from "./tradeNotes";

// Trade journal notes. The trade_notes table has self-RLS, so the
// user-scoped client is enough — one note per order per user.

export const listMyTradeNotes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("trade_notes")
      .select("order_id, note, updated_at")
      .order("updated_at", { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const upsertTradeNote = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        order_id: z.string().uuid(),
        note: z.string().max(TRADE_NOTE_MAX_LEN + 1_000), // normalized server-side
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const note = noteOrNull(data.note);

    // An empty note means "remove the note" — the row goes away.
    if (note === null) {
      const { error } = await context.supabase
        .from("trade_notes")
        .delete()
        .eq("order_id", data.order_id)
        .eq("user_id", context.userId);
      if (error) throw new Error(error.message);
      return { ok: true as const, deleted: true as const };
    }

    const { error } = await context.supabase.from("trade_notes").upsert(
      {
        order_id: data.order_id,
        user_id: context.userId,
        note,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "order_id" },
    );
    if (error) throw new Error(error.message);
    return { ok: true as const, deleted: false as const };
  });
