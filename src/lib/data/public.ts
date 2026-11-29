import "server-only";
import { createPublicClient } from "../supabase/public";
import { isSupabaseConfigured } from "../supabase/env";
import { fetchDiscordUser } from "../discord";
import { fetchHeadshots } from "../roblox";
import type { Category, LeaderboardRow, Product, PublicStats, StaffMember, Testimonial } from "../types";

export interface Loaded<T> {
  data: T;
  error: string | null;
}

const NOT_CONFIGURED = "The store database isn't connected yet.";

async function run<T>(fallback: T, fn: () => Promise<{ data: T | null; error: { message: string } | null }>): Promise<Loaded<T>> {
  if (!isSupabaseConfigured()) return { data: fallback, error: NOT_CONFIGURED };
  try {
    const { data, error } = await fn();
    if (error) {
      console.error("[public data]", error.message);
      return { data: fallback, error: "Couldn't load this right now." };
    }
    return { data: data ?? fallback, error: null };
  } catch (e) {
    console.error("[public data]", e);
    return { data: fallback, error: "Couldn't load this right now." };
  }
}

export const getCatalogue = async () => {
  const [cats, prods] = await Promise.all([
    run<Category[]>([], async () => await createPublicClient().from("categories").select("*").order("sort_order")),
    run<Product[]>([], async () => await createPublicClient().from("products").select("*").order("sort_order")),
  ]);
  return { categories: cats.data, products: prods.data, error: cats.error ?? prods.error };
};

export const getStats = async (): Promise<Loaded<PublicStats | null>> => {
  const r = await run<PublicStats[]>([], async () => await createPublicClient().rpc("public_stats"));
  const row = r.data[0];
  return {
    data: row
      ? {
          total_customers: Number(row.total_customers),
          completed_orders: Number(row.completed_orders),
          total_yen: Number(row.total_yen),
          total_robux: Number(row.total_robux),
        }
      : null,
    error: r.error,
  };
};

export type LeaderboardEntry = LeaderboardRow & { avatar: string | null };

export const getLeaderboard = async (limit = 25): Promise<Loaded<LeaderboardEntry[]>> => {
  const r = await run<LeaderboardRow[]>([], async () => await createPublicClient().rpc("public_leaderboard", { p_limit: limit }));
  const heads = await fetchHeadshots(r.data.map((x) => Number(x.roblox_user_id)).filter(Boolean));
  return {
    data: r.data.map((x) => ({
      ...x,
      rank_position: Number(x.rank_position),
      completed_orders: Number(x.completed_orders),
      total_spent: Number(x.total_spent),
      avatar: x.roblox_user_id ? heads[Number(x.roblox_user_id)] ?? null : null,
    })),
    error: r.error,
  };
};

export type StaffWithAvatar = StaffMember & {
  resolvedAvatar: string | null;
  avatarSource: "discord" | "manual" | null;
  discordUsername: string | null;
  discordDisplayName: string | null;
};

export const getStaff = async (): Promise<Loaded<StaffWithAvatar[]>> => {
  const r = await run<StaffMember[]>([], async () =>
    await createPublicClient().from("staff_members").select("*").order("is_owner", { ascending: false }).order("sort_order"),
  );
  const enriched = await Promise.all(
    r.data.map(async (s): Promise<StaffWithAvatar> => {
      const d = s.discord_id ? await fetchDiscordUser(s.discord_id) : null;
      const base = { ...s, discordUsername: d?.username ?? s.discord_username ?? null, discordDisplayName: d?.displayName ?? null };
      if (s.avatar_url) return { ...base, resolvedAvatar: s.avatar_url, avatarSource: "manual" };
      return { ...base, resolvedAvatar: d?.avatarUrl ?? null, avatarSource: d?.avatarUrl ? "discord" : null };
    }),
  );
  return { data: enriched, error: r.error };
};

export const getTestimonials = async () =>
  run<Testimonial[]>([], async () =>
    await createPublicClient().from("testimonials").select("*").eq("is_published", true).order("created_at", { ascending: false }).limit(12),
  );
