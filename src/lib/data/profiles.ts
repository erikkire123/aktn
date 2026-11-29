import "server-only";
import { fetchDiscordUser, fetchGuildMember, findGuildMemberByName, type DiscordRole } from "../discord";
import type { Rank } from "../ranks";
import { fetchHeadshots } from "../roblox";
import { createServiceClient } from "../supabase/admin";
import { isSupabaseConfigured } from "../supabase/env";
import type { CustomerStats } from "../types";
import { effectiveRank, filterShownRoles } from "../viewer";

export interface PublicOrder {
  id: string;
  order_number: number;
  transaction_at: string | null;
  total: number;
  items: { product_name: string; quantity: number }[];
}

export interface PublicProfile {
  displayName: string;
  discordUsername: string | null;
  robloxUsername: string | null;
  avatar: string | null;
  roles: DiscordRole[];
  rank: Rank | null;
  isCustomer: boolean;
  completedOrders: number;
  totalSpent: number;
  totalYen: number;
  firstPurchase: string | null;
  position: number | null;
  orders: PublicOrder[];
}

const db = () => createServiceClient();

/**
 * Public profile for anyone in the store's Discord server, or any customer.
 * Looks up, in order: Roblox username → Discord username on a customer record →
 * a member of the Discord server (username, display name or nickname).
 * Customers marked "hide from leaderboard" have no public profile.
 * Only safe fields leave this function — never notes, Discord IDs or payment details.
 */
export async function getPublicProfile(handleRaw: string): Promise<PublicProfile | null> {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  let handle: string;
  try {
    handle = decodeURIComponent(handleRaw).trim().replace(/^@/, "");
  } catch {
    return null;
  }
  if (!/^[\w.]{2,32}$/.test(handle)) return null;
  const h = handle.toLowerCase();
  const esc = handle.replace(/_/g, "\\_");

  // 1–2. A customer record by Roblox or Discord username
  const { data: rows } = await db()
    .from("customer_stats")
    .select("*")
    .or(`roblox_username.ilike.${esc},discord_username.ilike.${esc}`)
    .limit(5);
  const list = (rows ?? []) as CustomerStats[];
  const byName = list.find((r) => r.roblox_username.toLowerCase() === h) ?? list.find((r) => r.discord_username?.toLowerCase() === h);
  if (byName) return byName.hide_from_leaderboard ? null : fromCustomer(byName);

  // 3. Any member of the Discord server
  const member = await findGuildMemberByName(handle);
  if (!member) return null;
  const { data: linked } = await db().from("customer_stats").select("*").eq("discord_id", member.id).maybeSingle();
  if (linked) return (linked as CustomerStats).hide_from_leaderboard ? null : fromCustomer(linked as CustomerStats, member);

  const { rank } = effectiveRank(null, member.roles);
  return {
    displayName: member.displayName ?? member.username,
    discordUsername: member.username,
    robloxUsername: null,
    avatar: member.avatarUrl,
    roles: await filterShownRoles(member.roles),
    rank: rank && rank.discount > 0 ? rank : null,
    isCustomer: false,
    completedOrders: 0,
    totalSpent: 0,
    totalYen: 0,
    firstPurchase: null,
    position: null,
    orders: [],
  };
}

async function fromCustomer(c: CustomerStats, member?: Awaited<ReturnType<typeof findGuildMemberByName>>): Promise<PublicProfile> {
  const [orders, discord, guildMember, heads, lb] = await Promise.all([
    db()
      .from("orders")
      .select("id, order_number, transaction_at, total, items:order_items(product_name, quantity)")
      .eq("customer_id", c.id)
      .eq("status", "completed")
      .order("transaction_at", { ascending: false, nullsFirst: false })
      .order("order_number", { ascending: false })
      .limit(50)
      .then((r) => (r.data ?? []) as PublicOrder[]),
    !member && c.discord_id ? fetchDiscordUser(c.discord_id) : Promise.resolve(null),
    !member && c.discord_id ? fetchGuildMember(c.discord_id) : Promise.resolve(null),
    c.roblox_user_id ? fetchHeadshots([Number(c.roblox_user_id)]) : Promise.resolve({} as Record<number, string>),
    db().rpc("public_leaderboard", { p_limit: 100 }),
  ]);

  const allRoles = member?.roles ?? guildMember?.roles ?? [];
  const { rank } = effectiveRank(c, allRoles);
  const position = ((lb.data ?? []) as { rank_position: number; roblox_username: string }[]).find((r) => r.roblox_username === c.roblox_username)?.rank_position ?? null;
  const discordName = member ? (member.displayName ?? member.username) : discord?.displayName ?? null;

  return {
    displayName: discordName ?? c.roblox_username,
    discordUsername: member?.username ?? discord?.username ?? c.discord_username ?? null,
    robloxUsername: c.roblox_username,
    avatar: member?.avatarUrl ?? discord?.avatarUrl ?? (c.roblox_user_id ? heads[Number(c.roblox_user_id)] ?? null : null),
    roles: await filterShownRoles(allRoles),
    rank: rank && rank.discount > 0 ? rank : null,
    isCustomer: true,
    completedOrders: c.completed_orders,
    totalSpent: Number(c.total_spent),
    totalYen: Number(c.total_yen),
    firstPurchase: c.first_purchase_at,
    position: position ? Number(position) : null,
    orders,
  };
}
