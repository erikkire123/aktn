/** Profile badges — all derived from real order data, nothing hand-entered. */
export interface ProfileBadge {
  id: string;
  label: string;
  hint: string;
  tone: "gold" | "red" | "silver" | "neutral";
}

interface Input {
  position: number | null;
  completedOrders: number;
  totalYen: number;
  items: { product_name: string; category_name?: string; quantity: number }[];
  isStaff: boolean;
}

const bundleOf = (name: string) => {
  const m = name.match(/×\s*([\d,]+)/);
  return m ? Number(m[1].replace(/,/g, "")) : 1;
};

export function computeBadges(i: Input): ProfileBadge[] {
  const b: ProfileBadge[] = [];
  if (i.isStaff) b.push({ id: "staff", label: "Staff", hint: "Part of the AKTN Store team", tone: "red" });
  if (i.position === 1) b.push({ id: "top1", label: "#1 Spender", hint: "Top of the leaderboard", tone: "gold" });
  else if (i.position && i.position <= 3) b.push({ id: "top3", label: "Top 3 Spender", hint: `#${i.position} on the leaderboard`, tone: "gold" });
  else if (i.position && i.position <= 10) b.push({ id: "top10", label: "Top 10 Spender", hint: `#${i.position} on the leaderboard`, tone: "silver" });

  if (i.totalYen >= 10_000_000) b.push({ id: "yen10m", label: "Yen Whale", hint: "Bought 10m+ Yen", tone: "gold" });
  else if (i.totalYen >= 1_000_000) b.push({ id: "yen1m", label: "Yen Collector", hint: "Bought 1m+ Yen", tone: "silver" });

  const crates = i.items.filter((x) => /crate/i.test(x.category_name ?? x.product_name)).reduce((s, x) => s + bundleOf(x.product_name) * x.quantity, 0);
  if (crates >= 1000) b.push({ id: "crates1000", label: "Crate Hoarder", hint: `${crates.toLocaleString("en-US")} crates bought`, tone: "gold" });
  else if (crates >= 100) b.push({ id: "crates100", label: "Crate Opener", hint: `${crates.toLocaleString("en-US")} crates bought`, tone: "silver" });

  if (i.items.some((x) => /exclusive/i.test(x.category_name ?? ""))) b.push({ id: "exclusive", label: "Collector", hint: "Owns an exclusive item", tone: "red" });
  if (i.completedOrders >= 10) b.push({ id: "regular", label: "Regular", hint: "10+ completed orders", tone: "neutral" });
  return b;
}
