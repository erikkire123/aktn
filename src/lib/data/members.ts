import "server-only";
import { createServiceClient } from "../supabase/admin";
import { memberLites } from "./invites";

export interface MemberRow {
  id: string;
  name: string;
  username: string | null;
  avatar: string | null;
  joinedAt: string | null;
  inServer: boolean;
  invitedById: string | null;
  invitedByName: string | null;
  invitesMade: number;
  owedYen: number;
  customerId: string | null;
  roblox: string | null;
  spent: number;
  orders: number;
}

/** Every server member (plus anyone in the invite log who has left), joined with invites + customer data. */
export async function memberDirectory(): Promise<{ rows: MemberRow[]; memberListOk: boolean }> {
  const db = createServiceClient();
  const [members, invitesRes, statsRes, custRes] = await Promise.all([
    memberLites(),
    db.from("invites").select("inviter_id, inviter_name, invited_id, invited_name"),
    db.from("inviter_stats").select("inviter_id, valid_invites, owed_yen"),
    db.from("customer_stats").select("id, discord_id, roblox_username, total_spent, completed_orders").not("discord_id", "is", null),
  ]);
  const invites = (invitesRes.data ?? []) as { inviter_id: string; inviter_name: string; invited_id: string; invited_name: string }[];
  const stats = new Map((statsRes.data ?? []).map((s) => [s.inviter_id as string, s]));
  const customers = new Map((custRes.data ?? []).map((c) => [c.discord_id as string, c]));
  const invitedBy = new Map(invites.map((i) => [i.invited_id, i]));
  const nameOf = new Map<string, string>();
  invites.forEach((i) => {
    if (i.inviter_name) nameOf.set(i.inviter_id, i.inviter_name);
    if (i.invited_name) nameOf.set(i.invited_id, i.invited_name);
  });
  members.forEach((m) => nameOf.set(m.id, m.name));

  const row = (id: string, base: Partial<MemberRow>): MemberRow => {
    const inv = invitedBy.get(id);
    const st = stats.get(id);
    const c = customers.get(id);
    return {
      id,
      name: base.name ?? nameOf.get(id) ?? id,
      username: base.username ?? null,
      avatar: base.avatar ?? null,
      joinedAt: base.joinedAt ?? null,
      inServer: base.inServer ?? false,
      invitedById: inv?.inviter_id ?? null,
      invitedByName: inv ? (nameOf.get(inv.inviter_id) ?? inv.inviter_id) : null,
      invitesMade: Number(st?.valid_invites ?? 0),
      owedYen: Number(st?.owed_yen ?? 0),
      customerId: (c?.id as string) ?? null,
      roblox: (c?.roblox_username as string) ?? null,
      spent: Number(c?.total_spent ?? 0),
      orders: Number(c?.completed_orders ?? 0),
    };
  };

  const rows = members.map((m) => row(m.id, { name: m.name, username: m.username, avatar: m.avatar, joinedAt: m.joinedAt, inServer: true }));
  const seen = new Set(rows.map((r) => r.id));
  for (const id of new Set([...invites.map((i) => i.invited_id), ...invites.map((i) => i.inviter_id)])) if (!seen.has(id)) rows.push(row(id, {}));
  return { rows, memberListOk: members.length > 0 };
}
