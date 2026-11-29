import "server-only";
import { cache } from "react";
import { discordIdOf, displayNameOf, getSessionState } from "./auth";
import { fetchGuildMember, type DiscordRole } from "./discord";
import { rankFor, type Rank } from "./ranks";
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
  rank: Rank | null;
}

/** The signed-in Discord user (customer or staff), or null. Validated server-side. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const discordId = discordIdOf(data.user);
  if (!discordId) return null;
  const meta = data.user.user_metadata ?? {};

  const { data: customer } = await createServiceClient().from("customer_stats").select("*").eq("discord_id", discordId).maybeSingle();
  const c = customer as CustomerStats | null;
  const session = await getSessionState();

  return {
    discordId,
    name: displayNameOf(data.user),
    username: typeof meta.name === "string" ? meta.name.replace(/#0$/, "") : null,
    avatarUrl: (meta.avatar_url as string | undefined) ?? null,
    isAdmin: session.status === "ok",
    customer: c,
    rank: c ? rankFor(c.completed_orders, Number(c.total_spent)) : null,
  };
});

/** The Discord server roles chosen in the dashboard that this member has. */
export async function viewerRoles(discordId: string): Promise<DiscordRole[]> {
  const shown = await getShownRoleIds();
  if (!shown.length) return [];
  const member = await fetchGuildMember(discordId);
  if (!member) return [];
  return member.roles.filter((r) => shown.includes(r.id)).sort((a, b) => b.position - a.position);
}

export async function getShownRoleIds(): Promise<string[]> {
  try {
    const { data } = await createServiceClient().from("store_settings").select("value").eq("key", "customer_roles").maybeSingle();
    return Array.isArray(data?.value) ? (data!.value as string[]) : [];
  } catch {
    return [];
  }
}
