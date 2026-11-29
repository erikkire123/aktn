import "server-only";
import { computeBadges, type ProfileBadge } from "../badges";
import { fetchDiscordUser, fetchGuildMember, findGuildMemberByName, type DiscordRole, type GuildMemberProfile } from "../discord";
import { rankFor, type Rank } from "../ranks";
import { fetchHeadshots } from "../roblox";
import { createServiceClient } from "../supabase/admin";
import { isSupabaseConfigured } from "../supabase/env";
import type { CustomerStats } from "../types";
import { effectiveRank, filterShownRoles, type Viewer } from "../viewer";

export interface PublicOrder {
  id: string;
  order_number: number;
  transaction_at: string | null;
  completed_at: string | null;
  total: number;
  status: string;
  items: { product_name: string; category_name: string; quantity: number }[];
}

export interface PublicProfile {
  handle: string;
  displayName: string;
  discordUsername: string | null;
  robloxUsername: string | null;
  avatar: string | null;
  accent: string | null; // colour of their highest shown role
  roles: DiscordRole[];
  rank: Rank | null;
  orderRank: Rank | null; // rank from orders only (for progress)
  isCustomer: boolean;
  isMember: boolean;
  hidden: boolean;
  badges: ProfileBadge[];
  completedOrders: number;
  totalSpent: number;
  totalYen: number;
  firstPurchase: string | null;
  position: number | null;
  orders: PublicOrder[];
  /** server-only: used to detect "this is you" — never rendered */
  ownerDiscordId: string | null;
  customerId: string | null;
}

const db = () => createServiceClient();

/**
 * Public profile for any customer or any member of the store's Discord server.
 * Lookup order: Roblox username → Discord username on a customer → server member
 * (username, display name or nickname) → the signed-in viewer themselves.
 * Hidden customers are only visible to themselves.
 * Never exposes notes, Discord IDs or payment details in rendered output.
 */
export async function getPublicProfile(handleRaw: string, viewer: Viewer | null): Promise<PublicProfile | null> {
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
  const canSee = (c: CustomerStats) => !c.hide_from_leaderboard || (viewer && c.discord_id === viewer.discordId);

  const { data: rows } = await db().from("customer_stats").select("*").or(`roblox_username.ilike.${esc},discord_username.ilike.${esc}`).limit(5);
  const list = (rows ?? []) as CustomerStats[];
  const byName = list.find((r) => r.roblox_username.toLowerCase() === h) ?? list.find((r) => r.discord_username?.toLowerCase() === h);
  if (byName) return canSee(byName) ? fromCustomer(handle, byName) : null;

  const member = await findGuildMemberByName(handle);
  if (member) {
    const { data: linked } = await db().from("customer_stats").select("*").eq("discord_id", member.id).maybeSingle();
    if (linked) return canSee(linked as CustomerStats) ? fromCustomer(handle, linked as CustomerStats, member) : null;
    return fromMember(handle, member, viewer);
  }

  // The signed-in user looking at their own handle, even if they're not in the server yet.
  if (viewer && viewer.username?.toLowerCase() === h) {
    return {
      ...empty(handle),
      displayName: viewer.name,
      discordUsername: viewer.username,
      avatar: viewer.avatarUrl,
      roles: await filterShownRoles(viewer.allRoles),
      rank: viewer.rank && viewer.rank.discount > 0 ? viewer.rank : null,
      ownerDiscordId: viewer.discordId,
    };
  }
  return null;
}

function empty(handle: string): PublicProfile {
  return {
    handle,
    displayName: handle,
    discordUsername: null,
    robloxUsername: null,
    avatar: null,
    accent: null,
    roles: [],
    rank: null,
    orderRank: null,
    isCustomer: false,
    isMember: false,
    hidden: false,
    badges: [],
    completedOrders: 0,
    totalSpent: 0,
    totalYen: 0,
    firstPurchase: null,
    position: null,
    orders: [],
    ownerDiscordId: null,
    customerId: null,
  };
}

async function isStaff(discordId: string | null) {
  if (!discordId) return false;
  const { data } = await db().from("staff_members").select("id").eq("discord_id", discordId).eq("is_visible", true).limit(1);
  return !!data?.length;
}

async function fromMember(handle: string, m: GuildMemberProfile, viewer: Viewer | null): Promise<PublicProfile> {
  const { rank } = effectiveRank(null, m.roles);
  const roles = await filterShownRoles(m.roles);
  const staff = await isStaff(m.id);
  void viewer;
  return {
    ...empty(handle),
    displayName: m.displayName ?? m.username,
    discordUsername: m.username,
    avatar: m.avatarUrl,
    accent: roles.find((r) => r.color)?.color ?? null,
    roles,
    rank: rank && rank.discount > 0 ? rank : null,
    isMember: true,
    badges: computeBadges({ position: null, completedOrders: 0, totalYen: 0, items: [], isStaff: staff }),
    ownerDiscordId: m.id,
  };
}

async function fromCustomer(handle: string, c: CustomerStats, member?: GuildMemberProfile): Promise<PublicProfile> {
  const [orders, discord, guildMember, heads, lb, staff] = await Promise.all([
    db()
      .from("orders")
      .select("id, order_number, transaction_at, completed_at, total, status, items:order_items(product_name, category_name, quantity)")
      .eq("customer_id", c.id)
      .eq("status", "completed")
      .order("transaction_at", { ascending: false, nullsFirst: false })
      .order("order_number", { ascending: false })
      .limit(100)
      .then((r) => (r.data ?? []) as PublicOrder[]),
    !member && c.discord_id ? fetchDiscordUser(c.discord_id) : Promise.resolve(null),
    !member && c.discord_id ? fetchGuildMember(c.discord_id) : Promise.resolve(null),
    c.roblox_user_id ? fetchHeadshots([Number(c.roblox_user_id)]) : Promise.resolve({} as Record<number, string>),
    db().rpc("public_leaderboard", { p_limit: 100 }),
    isStaff(c.discord_id),
  ]);

  const allRoles = member?.roles ?? guildMember?.roles ?? [];
  const roles = await filterShownRoles(allRoles);
  const { rank } = effectiveRank(c, allRoles);
  const positionRaw = ((lb.data ?? []) as { rank_position: number; roblox_username: string }[]).find((r) => r.roblox_username === c.roblox_username)?.rank_position;
  const position = c.hide_from_leaderboard || !positionRaw ? null : Number(positionRaw);
  const discordName = member ? (member.displayName ?? member.username) : (discord?.displayName ?? null);

  return {
    handle,
    displayName: discordName ?? c.roblox_username,
    discordUsername: member?.username ?? discord?.username ?? c.discord_username ?? null,
    robloxUsername: c.roblox_username,
    avatar: member?.avatarUrl ?? discord?.avatarUrl ?? (c.roblox_user_id ? (heads[Number(c.roblox_user_id)] ?? null) : null),
    accent: roles.find((r) => r.color)?.color ?? null,
    roles,
    rank: rank && rank.discount > 0 ? rank : null,
    orderRank: rankFor(c.completed_orders, Number(c.total_spent)),
    isCustomer: true,
    isMember: allRoles.length > 0,
    hidden: c.hide_from_leaderboard,
    badges: computeBadges({ position, completedOrders: c.completed_orders, totalYen: Number(c.total_yen), items: orders.flatMap((o) => o.items), isStaff: staff }),
    completedOrders: c.completed_orders,
    totalSpent: Number(c.total_spent),
    totalYen: Number(c.total_yen),
    firstPurchase: c.first_purchase_at,
    position,
    orders,
    ownerDiscordId: c.discord_id,
    customerId: c.id,
  };
}

/** Pending orders — only ever shown to the profile's owner. */
export async function ownerPendingOrders(customerId: string) {
  const { data } = await db()
    .from("orders")
    .select("id, order_number, transaction_at, completed_at, total, status, items:order_items(product_name, category_name, quantity)")
    .eq("customer_id", customerId)
    .eq("status", "pending")
    .order("created_at", { ascending: false });
  return (data ?? []) as PublicOrder[];
}
