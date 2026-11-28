import type { PaymentMethod } from "./types";

/** Roblox Premium payments get 30% off listed (Gamepass) prices. */
export const PREMIUM_DISCOUNT = 30;

/**
 * Only the single highest qualifying discount applies — discounts never stack.
 * (Premium 30% vs. loyalty rank 3–10%.)
 */
export function resolveDiscount(opts: { paymentMethod: PaymentMethod; rankDiscount: number; rankName?: string }) {
  const candidates: { percent: number; source: string }[] = [{ percent: 0, source: "none" }];
  if (opts.paymentMethod === "premium") candidates.push({ percent: PREMIUM_DISCOUNT, source: "Roblox Premium" });
  if (opts.rankDiscount > 0) candidates.push({ percent: opts.rankDiscount, source: opts.rankName ? `Rank: ${opts.rankName}` : "Loyalty rank" });
  return candidates.reduce((best, c) => (c.percent > best.percent ? c : best));
}

export function discountAmount(subtotal: number, percent: number) {
  return Math.round((subtotal * percent) / 100);
}

export function applyDiscount(subtotal: number, percent: number) {
  const amount = discountAmount(subtotal, percent);
  return { subtotal, percent, amount, total: subtotal - amount };
}

export const premiumPrice = (price: number) => price - discountAmount(price, PREMIUM_DISCOUNT);
