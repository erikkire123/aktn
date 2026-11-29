import "server-only";
import { fetchDiscordUser, fetchGuildMember } from "../discord";
import { fetchHeadshots } from "../roblox";
import { createServiceClient } from "../supabase/admin";
import { isSupabaseConfigured } from "../supabase/env";
import type { CustomerStats } from "../types";
import { effectiveRank, filterShownRoles } from "../viewer";

export interface PublicOrder {
  id: string;
  order_number: number;
  transaction_at: string;
  total: number;
  items: { product_name: string; quantity: number }[];
}

/**
 * Public profile by Roblox username or Discord username (case-insensitive, "@" optional).
 * Customers hidden from the leaderboard have no public profile.
 * Only safe fields leave this function — never notes, Discord IDs or payment details.
 */
export async function getPublicProfile(handleRaw: string) {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  const handle = decodeURIComponent(handleRaw).trim().replace(/^@/, "");
  if (!/^[\w.]{2,40}$/.test(handle)) return null;
  const db = createServiceClient();

  const { data: rows } = await db
    .from("customer_stats")
    .select("*")
    .or(`roblox_username.ilike.${handle.replace(/_/g, "\\_")},discord_username.ilike.${handle.replace(/_/g, "\\_")}`)
    .eq("hide_from_leaderboard", false)
    .limit(5);
  const h = handle.toLowerCase();
  const list = (rows ?? []) as CustomerStats[];
  // Roblox username wins over Discord username if both match different people.
  const c = list.find((r) => r.roblox_username.toLowerCase() === h) ?? list.find((r) => r.discord_username?.toLowerCase() === h);
  if (!c) return null;

  const [orders, discord, member, heads, lb] = await Promise.all([
    db
      .from("orders")
      .select("id, order_number, transaction_at, total, items:order_items(product_name, quantity)")
      .eq("customer_id", c.id)
      .eq("status", "completed")
      .order("transaction_at", { ascending: false })
      .limit(50)
      .then((r) => (r.data ?? []) as PublicOrder[]),
    c.discord_id ? fetchDiscordUser(c.discord_id) : Promise.resolve(null),
    c.discord_id ? fetchGuildMember(c.discord_id) : Promise.resolve(null),
    c.roblox_user_id ? fetchHeadshots([Number(c.roblox_user_id)]) : Promise.resolve({} as Record<number, string>),
    db.rpc("public_leaderboard", { p_limit: 100 }),
  ]);

  const allRoles = member?.roles ?? [];
  const { rank } = effectiveRank(c, allRoles);
  const position = ((lb.data ?? []) as { rank_position: number; roblox_username: string }[]).find((r) => r.roblox_username === c.roblox_username)?.rank_position ?? null;

  return {
    robloxUsername: c.roblox_username,
    robloxUserId: c.roblox_user_id,
    discordName: discord?.displayName ?? null,
    discordUsername: discord?.username ?? c.discord_username ?? null,
    avatar: discord?.avatarUrl ?? (c.roblox_user_id ? heads[Number(c.roblox_user_id)] ?? null : null),
    roles: await filterShownRoles(allRoles),
    rank,
    completedOrders: c.completed_orders,
    totalSpent: Number(c.total_spent),
    totalYen: Number(c.total_yen),
    firstPurchase: c.first_purchase_at,
    position: position ? Number(position) : null,
    orders,
  };
}
