import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { discordIdOf, displayNameOf, getSessionState } from "./auth";
import { fetchGuildMember, type DiscordRole } from "./discord";
import { bestRank, rankFor, rankFromRoleNames, type Rank } from "./ranks";
import { createServiceClient } from "./supabase/admin";
import { isSupabaseConfigured } from "./supabase/env";
import { createSessionClient } from "./supabase/server";
import type { CustomerStats } from "./types";

export interface Viewer {
  discordId: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
  isAdmin: boolean;
  customer: CustomerStats | null;
  /** best of: rank from completed orders, rank from Discord roles */
  rank: Rank | null;
  rankSource: "orders" | "discord" | null;
  /** all of the member's server roles (unfiltered) */
  allRoles: DiscordRole[];
}

/**
 * The signed-in Discord user (customer or staff), or null. Validated server-side.
 * Pass fresh=true to bypass the short Discord role cache (profile page).
 */
export const getViewer = cache(async (fresh: boolean = false): Promise<Viewer | null> => {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const discordId = discordIdOf(data.user);
  if (!discordId) return null;
  const meta = data.user.user_metadata ?? {};

  const [{ data: customer }, session, member] = await Promise.all([
    createServiceClient().from("customer_stats").select("*").eq("discord_id", discordId).maybeSingle(),
    getSessionState(),
    fetchGuildMember(discordId, { fresh }),
  ]);
  const c = customer as CustomerStats | null;
  const allRoles = member?.roles ?? [];
  const { rank, source } = effectiveRank(c, allRoles);

  return {
    discordId,
    name: displayNameOf(data.user),
    username: typeof meta.name === "string" ? meta.name.replace(/#0$/, "") : null,
    avatarUrl: (meta.avatar_url as string | undefined) ?? null,
    isAdmin: session.status === "ok",
    customer: c,
    rank,
    rankSource: source,
    allRoles,
  };
});

/** Higher of order-history rank and Discord-role rank. */
export function effectiveRank(c: Pick<CustomerStats, "completed_orders" | "total_spent"> | null, roles: DiscordRole[]) {
  const fromOrders = c ? rankFor(c.completed_orders, Number(c.total_spent)) : null;
  const fromRoles = rankFromRoleNames(roles.map((r) => r.name));
  const best = bestRank(fromOrders, fromRoles);
  if (best.discount === 0) return { rank: fromOrders, source: fromOrders ? ("orders" as const) : null };
  const source = fromRoles && fromRoles.discount === best.discount && (!fromOrders || fromOrders.discount < best.discount) ? ("discord" as const) : ("orders" as const);
  return { rank: best, source };
}

/** Only the roles picked in the dashboard, highest first. */
export async function filterShownRoles(roles: DiscordRole[]): Promise<DiscordRole[]> {
  const shown = await getShownRoleIds();
  return roles.filter((r) => shown.includes(r.id)).sort((a, b) => b.position - a.position);
}

/** The Discord server roles chosen in the dashboard that this member has. */
export async function viewerRoles(discordId: string, fresh = false): Promise<DiscordRole[]> {
  const member = await fetchGuildMember(discordId, { fresh });
  return member ? filterShownRoles(member.roles) : [];
}

/** Rank granted by a member's Discord roles (null if none). */
export async function discordRank(discordId: string | null, fresh = false) {
  if (!discordId) return null;
  const member = await fetchGuildMember(discordId, { fresh });
  return member ? rankFromRoleNames(member.roles.map((r) => r.name)) : null;
}

/** Role IDs picked in the dashboard — cached (tag "settings"), cleared when saved. */
export const getShownRoleIds = unstable_cache(
  async (): Promise<string[]> => {
    try {
      const { data } = await createServiceClient().from("store_settings").select("value").eq("key", "customer_roles").maybeSingle();
      return Array.isArray(data?.value) ? (data!.value as string[]) : [];
    } catch {
      return [];
    }
  },
  ["shown-role-ids"],
  { revalidate: 300, tags: ["settings"] },
);
