import "server-only";
import { listGuildMembers, type GuildMemberProfile } from "../discord";
import { createServiceClient } from "../supabase/admin";
import type { Invite, InviteRedemption, InviterStats } from "../types";

const db = () => createServiceClient();
const num = (v: unknown) => Number(v ?? 0);

export async function inviteRewardYen(): Promise<number> {
  const { data } = await db().from("store_settings").select("value").eq("key", "invite_reward_yen").maybeSingle();
  return Math.max(0, num(data?.value));
}

export async function listInviterStats(): Promise<InviterStats[]> {
  const { data, error } = await db().from("inviter_stats").select("*").order("valid_invites", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({ ...r, earned_yen: num(r.earned_yen), redeemed_yen: num(r.redeemed_yen), owed_yen: num(r.owed_yen) })) as InviterStats[];
}

export async function listInvites(filter: { inviterId?: string } = {}): Promise<Invite[]> {
  let q = db().from("invites").select("*").order("created_at", { ascending: false }).limit(5000);
  if (filter.inviterId) q = q.eq("inviter_id", filter.inviterId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({ ...r, reward_yen: num(r.reward_yen) })) as Invite[];
}

export async function listRedemptions(inviterId?: string): Promise<InviteRedemption[]> {
  let q = db().from("invite_redemptions").select("*").order("created_at", { ascending: false }).limit(1000);
  if (inviterId) q = q.eq("inviter_id", inviterId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({ ...r, yen: num(r.yen) })) as InviteRedemption[];
}

export async function inviteOf(invitedId: string): Promise<Invite | null> {
  const { data } = await db().from("invites").select("*").eq("invited_id", invitedId).maybeSingle();
  return (data as Invite | null) ?? null;
}

/** Light member list for pickers: id, names, avatar. */
export interface MemberLite {
  id: string;
  username: string;
  name: string;
  avatar: string;
  joinedAt: string | null;
}
export async function memberLites(): Promise<MemberLite[]> {
  const all: GuildMemberProfile[] = await listGuildMembers().catch(() => []);
  return all.map((m) => ({ id: m.id, username: m.username, name: m.nick ?? m.displayName ?? m.username, avatar: m.avatarUrl, joinedAt: m.joinedAt }));
}
