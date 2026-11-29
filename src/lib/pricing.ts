import type { PaymentMethod } from "./types";

/**
 * Roblox Plus transfers skip Roblox's 30% marketplace tax, so Plus payments
 * get 30% off listed (Gamepass) prices.
 */
export const PLUS_DISCOUNT = 30;

export function discountAmount(subtotal: number, percent: number) {
  return Math.round((subtotal * percent) / 100);
}

export const plusPrice = (price: number) => price - discountAmount(price, PLUS_DISCOUNT);

/**
 * Plus and loyalty rank discounts STACK:
 *   1. Plus removes the 30% tax  → price × 0.7
 *   2. the rank discount then applies to that price → × (1 − rank%)
 * e.g. VIP (10%) paying with Plus: 1,000 → 700 → 630 R$.
 */
export function stackDiscounts(subtotal: number, opts: { paymentMethod: PaymentMethod; rankDiscount: number; rankName?: string }) {
  const plusAmount = opts.paymentMethod === "plus" ? discountAmount(subtotal, PLUS_DISCOUNT) : 0;
  const afterPlus = subtotal - plusAmount;
  const rankAmount = opts.rankDiscount > 0 ? discountAmount(afterPlus, opts.rankDiscount) : 0;
  const total = afterPlus - rankAmount;
  const parts: string[] = [];
  if (plusAmount || opts.paymentMethod === "plus") parts.push(`Plus ${PLUS_DISCOUNT}%`);
  if (opts.rankDiscount > 0) parts.push(`${opts.rankName ?? "Rank"} ${opts.rankDiscount}%`);
  const amount = subtotal - total;
  return {
    subtotal,
    plusAmount,
    rankAmount,
    amount,
    total,
    percent: subtotal ? Math.round((amount / subtotal) * 10000) / 100 : 0,
    source: parts.length ? parts.join(" + ") : "none",
  };
}

/** Single flat discount (used for manual overrides). */
export function applyDiscount(subtotal: number, percent: number) {
  const amount = discountAmount(subtotal, percent);
  return { subtotal, percent, amount, total: subtotal - amount };
}
