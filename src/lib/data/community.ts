import "server-only";
import { rankFor, type RankId } from "../ranks";
import { createServiceClient } from "../supabase/admin";
import { isSupabaseConfigured } from "../supabase/env";

export interface FeedItem {
  id: string;
  who: string; // Roblox username
  items: { product_name: string; quantity: number }[];
  at: string | null;
}

const ok = () => isSupabaseConfigured() && !!process.env.SUPABASE_SERVICE_ROLE_KEY;

/** Latest completed orders, newest first. Hidden customers are left out; no prices or notes. */
export async function recentPurchases(limit = 12): Promise<FeedItem[]> {
  if (!ok()) return [];
  try {
    const { data } = await createServiceClient()
      .from("orders")
      .select("id, completed_at, transaction_at, customer:customers!inner(roblox_username, hide_from_leaderboard), items:order_items(product_name, quantity)")
      .eq("status", "completed")
      .eq("customer.hide_from_leaderboard", false)
      // Real purchase date first; orders with an unknown date (backfilled) go last.
      .order("transaction_at", { ascending: false, nullsFirst: false })
      .order("completed_at", { ascending: false, nullsFirst: false })
      .limit(limit);
    return ((data ?? []) as unknown as { id: string; completed_at: string | null; transaction_at: string | null; customer: { roblox_username: string }; items: FeedItem["items"] }[]).map((o) => ({
      id: o.id,
      who: o.customer.roblox_username,
      items: o.items,
      at: o.transaction_at, // null → no time shown (date unknown)
    }));
  } catch {
    return [];
  }
}

export interface MemberCard {
  username: string;
  rank: RankId;
  rankName: string;
  orders: number;
}

/** Customers grouped by rank (public: name, rank and order count only). */
export async function customersByRank(): Promise<{ members: MemberCard[]; counts: Record<RankId, number> }> {
  const counts: Record<RankId, number> = { none: 0, customer: 0, returning: 0, loyal: 0, vip: 0 };
  if (!ok()) return { members: [], counts };
  try {
    const { data } = await createServiceClient()
      .from("customer_stats")
      .select("roblox_username, completed_orders, total_spent, hide_from_leaderboard")
      .eq("hide_from_leaderboard", false)
      .gt("completed_orders", 0)
      .order("total_spent", { ascending: false })
      .limit(500);
    const members = (data ?? []).map((c) => {
      const r = rankFor(c.completed_orders, Number(c.total_spent));
      counts[r.id]++;
      return { username: c.roblox_username, rank: r.id, rankName: r.name, orders: c.completed_orders };
    });
    return { members, counts };
  } catch {
    return { members: [], counts };
  }
}

export interface CommunityMember {
  username: string;
  name: string;
  avatar: string;
  roles: { id: string; name: string; color: string | null }[];
}

/**
 * Server members to show on the Community page: everyone with one of the
 * customer roles picked in the dashboard (or all members if none are picked).
 */
export async function communityMembers(): Promise<{ members: CommunityMember[]; filtered: boolean; roles: { id: string; name: string; color: string | null }[] }> {
  const [{ listGuildMembers }, { getShownRoleIds }] = await Promise.all([import("../discord"), import("../viewer")]);
  const [all, shown] = await Promise.all([listGuildMembers().catch(() => []), getShownRoleIds()]);
  const filtered = shown.length > 0;
  const members = all
    .map((m) => ({
      username: m.username,
      name: m.nick ?? m.displayName ?? m.username,
      avatar: m.avatarUrl,
      roles: m.roles.filter((r) => !filtered || shown.includes(r.id)).map((r) => ({ id: r.id, name: r.name, color: r.color })),
    }))
    .filter((m) => !filtered || m.roles.length > 0)
    .sort((a, b) => b.roles.length - a.roles.length || a.name.localeCompare(b.name))
    .slice(0, 2000);
  const roleMap = new Map<string, { id: string; name: string; color: string | null }>();
  members.forEach((m) => m.roles.forEach((r) => roleMap.set(r.id, r)));
  return { members, filtered, roles: [...roleMap.values()] };
}
