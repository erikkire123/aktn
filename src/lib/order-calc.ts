import { applyDiscount, stackDiscounts } from "./pricing";
import { bestRank, rankFor, type Rank } from "./ranks";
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
 * Automatic mode stacks Plus (30%) with the rank discount — see lib/pricing.ts.
 */
export function calculateOrder(
  lines: CalcLine[],
  payment: PaymentMethod,
  history: { orders: number; spent: number },
  discount: DiscountMode,
  /** rank granted by the customer's Discord roles, if any — the higher rank wins */
  roleRank?: Rank | null,
) {
  const priced = lines.map((l) => ({ ...l, line_total: l.unit_price * l.quantity }));
  const subtotal = priced.reduce((s, l) => s + l.line_total, 0);
  const yen_total = priced.reduce((s, l) => s + l.yen_amount * l.quantity, 0);
  const rank = bestRank(rankFor(history.orders, history.spent), roleRank);

  let percent: number, source: string, amount: number, total: number;
  if (discount.mode === "auto") {
    const s = stackDiscounts(subtotal, { paymentMethod: payment, rankDiscount: rank.discount, rankName: rank.name });
    percent = s.percent;
    source = s.source;
    amount = s.amount;
    total = s.total;
  } else {
    const pct = clampPct(discount.percent);
    const d = applyDiscount(subtotal, pct);
    percent = pct;
    source = discount.mode === "manual" ? "Manual" : discount.source;
    amount = d.amount;
    total = d.total;
  }
  return { lines: priced, subtotal, yen_total, discount_percent: percent, discount_source: source, discount_amount: amount, total, rank };
}

const clampPct = (n: number) => Math.min(100, Math.max(0, Math.round(n * 100) / 100));
