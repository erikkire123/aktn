import "server-only";
import type { AdminSession } from "./auth";
import { logActivity } from "./audit";
import { inviteRewardYen } from "./data/invites";
import { fetchJoinSources } from "./discord";
import { createServiceClient } from "./supabase/admin";

export type SyncResult = { added: number; updatedCodes: number; members: number; withInviter: number };

/**
 * Pulls "Invited by" from Discord (Server Settings → Members → Join Method) and
 * records any invite we don't have yet. Existing invites are never changed,
 * except to fill in a missing invite code — so manual edits and redemptions stay intact.
 */
export async function syncInvitesFromDiscord(actor: AdminSession): Promise<{ ok: true; data: SyncResult } | { ok: false; error: string }> {
  const res = await fetchJoinSources();
  if (!res.ok) return { ok: false, error: res.message };

  const names = new Map(res.rows.map((r) => [r.userId, r.name]));
  const joins = res.rows.filter((r) => !r.bot && r.inviterId && r.inviterId !== r.userId);
  const db = createServiceClient();

  const ids = joins.map((j) => j.userId);
  const existing = new Map<string, { id: string; invite_code: string | null }>();
  for (let i = 0; i < ids.length; i += 500) {
    const { data, error } = await db.from("invites").select("id, invited_id, invite_code").in("invited_id", ids.slice(i, i + 500));
    if (error) return { ok: false, error: error.message };
    for (const d of data ?? []) existing.set(d.invited_id, { id: d.id, invite_code: d.invite_code });
  }

  const rate = await inviteRewardYen();
  const fresh = joins
    .filter((j) => !existing.has(j.userId))
    .map((j) => ({
      inviter_id: j.inviterId!,
      inviter_name: names.get(j.inviterId!) ?? "",
      invited_id: j.userId,
      invited_name: j.name,
      joined_at: j.joinedAt,
      status: "valid" as const,
      reward_yen: rate,
      source: "discord" as const,
      invite_code: j.inviteCode,
      created_by: actor.discordId,
    }));
  for (let i = 0; i < fresh.length; i += 500) {
    const { error } = await db.from("invites").insert(fresh.slice(i, i + 500));
    if (error) return { ok: false, error: error.message };
  }

  let updatedCodes = 0;
  for (const j of joins) {
    const e = existing.get(j.userId);
    if (e && !e.invite_code && j.inviteCode) {
      await db.from("invites").update({ invite_code: j.inviteCode }).eq("id", e.id);
      updatedCodes++;
    }
  }

  const data = { added: fresh.length, updatedCodes, members: res.rows.length, withInviter: joins.length };
  if (fresh.length || updatedCodes) {
    await logActivity(actor, { action: "invite.synced", entityType: "invite", entityId: "discord", entityLabel: "Sync from Discord", after: { ...data, reward_yen_each: rate } });
  }
  return { ok: true, data };
}
