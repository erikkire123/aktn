import { applyDiscount, resolveDiscount } from "./pricing";
import { rankFor } from "./ranks";
import type { PaymentMethod } from "./types";

export interface CalcLine {
  product_id: string | null;
  product_name: string;
  category_name: string;
  unit_price: number;
  quantity: number;
  yen_amount: number;
}

export type DiscountMode = { mode: "auto" } | { mode: "keep"; percent: number; source: string } | { mode: "manual"; percent: number };

/**
 * Pure order maths — used by the order form preview AND re-run on the server,
 * which is the authoritative version that gets saved.
 *
 * `history` = the customer's completed orders EXCLUDING this order, so the
 * discount reflects the rank they held when placing it.
 */
export function calculateOrder(lines: CalcLine[], payment: PaymentMethod, history: { orders: number; spent: number }, discount: DiscountMode) {
  const priced = lines.map((l) => ({ ...l, line_total: l.unit_price * l.quantity }));
  const subtotal = priced.reduce((s, l) => s + l.line_total, 0);
  const yen_total = priced.reduce((s, l) => s + l.yen_amount * l.quantity, 0);
  const rank = rankFor(history.orders, history.spent);

  let percent: number;
  let source: string;
  if (discount.mode === "manual") {
    percent = clampPct(discount.percent);
    source = "Manual";
  } else if (discount.mode === "keep") {
    percent = clampPct(discount.percent);
    source = discount.source;
  } else {
    const best = resolveDiscount({ paymentMethod: payment, rankDiscount: rank.discount, rankName: rank.name });
    percent = best.percent;
    source = best.source;
  }
  const { amount, total } = applyDiscount(subtotal, percent);
  return { lines: priced, subtotal, yen_total, discount_percent: percent, discount_source: source, discount_amount: amount, total, rank };
}

const clampPct = (n: number) => Math.min(100, Math.max(0, Math.round(n * 100) / 100));
