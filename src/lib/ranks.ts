/**
 * Loyalty ranks — single source of truth.
 * Only COMPLETED orders count. Ranks are derived from live order data, so they
 * update the moment an admin marks an order completed.
 */
export type RankId = "none" | "customer" | "returning" | "loyal" | "vip";

export interface Rank {
  id: RankId;
  name: string;
  requirement: string;
  discount: number; // percent
  minOrders: number;
  minSpent: number | null; // alternative Robux threshold
}

export const RANKS: Rank[] = [
  { id: "customer", name: "Customer", requirement: "1 successful order", discount: 3, minOrders: 1, minSpent: null },
  { id: "returning", name: "Returning Customer", requirement: "2 successful orders", discount: 5, minOrders: 2, minSpent: null },
  { id: "loyal", name: "Loyal Customer", requirement: "3 successful orders", discount: 8, minOrders: 3, minSpent: null },
  { id: "vip", name: "VIP Customer", requirement: "5 successful orders OR 1,000 R$ spent", discount: 10, minOrders: 5, minSpent: 1000 },
];

export const NO_RANK: Rank = { id: "none", name: "New", requirement: "No completed orders yet", discount: 0, minOrders: 0, minSpent: null };

export function rankFor(completedOrders: number, totalSpent: number): Rank {
  // Highest qualifying rank wins — discounts never stack.
  for (let i = RANKS.length - 1; i >= 0; i--) {
    const r = RANKS[i];
    if (completedOrders >= r.minOrders || (r.minSpent !== null && totalSpent >= r.minSpent)) return r;
  }
  return NO_RANK;
}

export function nextRank(current: Rank): Rank | null {
  if (current.id === "none") return RANKS[0];
  const i = RANKS.findIndex((r) => r.id === current.id);
  return i >= 0 && i < RANKS.length - 1 ? RANKS[i + 1] : null;
}

/** Progress (0–1) towards the next rank and a human hint. */
export function rankProgress(completedOrders: number, totalSpent: number) {
  const current = rankFor(completedOrders, totalSpent);
  const next = nextRank(current);
  if (!next) return { current, next: null, progress: 1, hint: "Top rank reached" };
  const byOrders = Math.min(1, completedOrders / next.minOrders);
  const bySpend = next.minSpent ? Math.min(1, totalSpent / next.minSpent) : 0;
  const progress = Math.max(byOrders, bySpend);
  const ordersLeft = Math.max(0, next.minOrders - completedOrders);
  let hint = `${ordersLeft} more order${ordersLeft === 1 ? "" : "s"} to ${next.name}`;
  if (next.minSpent) hint += ` or ${Math.max(0, next.minSpent - totalSpent).toLocaleString("en-US")} R$ more spent`;
  return { current, next, progress, hint };
}

export const RANK_STYLE: Record<RankId, string> = {
  none: "text-white/50 border-white/10 bg-white/[0.03]",
  customer: "text-zinc-200 border-white/15 bg-white/[0.05]",
  returning: "text-sky-200 border-sky-300/20 bg-sky-300/[0.06]",
  loyal: "text-amber-200 border-amber-300/20 bg-amber-300/[0.06]",
  vip: "text-red-200 border-red-400/30 bg-red-500/[0.10]",
};

/**
 * Discord roles named exactly like a rank ("Customer", "Returning Customer",
 * "Loyal Customer", "VIP Customer" — case-insensitive) grant that rank.
 */
export function rankFromRoleNames(names: string[]): Rank | null {
  const set = new Set(names.map((n) => n.trim().toLowerCase()));
  for (let i = RANKS.length - 1; i >= 0; i--) if (set.has(RANKS[i].name.toLowerCase())) return RANKS[i];
  return null;
}

/** Whichever rank gives the bigger discount. */
export function bestRank(...ranks: (Rank | null | undefined)[]): Rank {
  return ranks.reduce<Rank>((best, r) => (r && r.discount > best.discount ? r : best), NO_RANK);
}
