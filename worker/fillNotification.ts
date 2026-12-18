// Builds the "trade opened" notification for a freshly filled live order.
// Pure and framework-free so it is trivially testable.

export type FillOrderLike = {
  symbol: string;
  side: string; // "buy" (long entry) | "sell" (short entry)
  quantity: number | null;
  filled_quantity: number | null;
  fill_price: number | null;
  price: number | null;
  leverage: number | null;
};

export function buildFillNotification(o: FillOrderLike): { title: string; body: string } {
  const qty = o.filled_quantity ?? o.quantity ?? 0;
  const px = o.fill_price ?? o.price ?? 0;
  const side = o.side === "sell" ? "short" : "long";
  const title = `Order filled: ${o.symbol} ${side} ${qty} @ ${px}`;
  const lev = o.leverage != null && o.leverage > 1 ? ` Leverage ${o.leverage}x.` : "";
  const body = `Your ${side} entry on ${o.symbol} was filled on the exchange.${lev} Quantity ${qty} at price ${px}.`;
  return { title, body };
}
