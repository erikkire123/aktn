"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { action } from "@/lib/action";
import { logActivity } from "@/lib/audit";
import { requireAction } from "@/lib/auth";
import { inviteRewardYen, memberLites } from "@/lib/data/invites";
import { fmt } from "@/lib/format";
import { createServiceClient } from "@/lib/supabase/admin";
import { type SyncResult, syncInvitesFromDiscord } from "@/lib/invite-sync";

const discordId = z.string().trim().regex(/^\d{15,21}$/, "Discord IDs are 15–21 digits");
const name = z.string().trim().max(64).default("");
const refresh = () => {
  revalidatePath("/admin/invites", "layout");
  revalidatePath("/admin/members");
  revalidatePath("/admin");
};

async function nameMap() {
  const list = await memberLites();
  return new Map(list.map((m) => [m.id, m.name]));
}

/* ------------------------------ settings ------------------------------ */

export async function setInviteReward(yen: number) {
  return action(async () => {
    const admin = await requireAction("invites.manage");
    const v = z.number().int().min(0).max(1_000_000_000).parse(yen);
    const before = await inviteRewardYen();
    const { error } = await createServiceClient().from("store_settings").upsert({ key: "invite_reward_yen", value: v, updated_at: new Date().toISOString(), updated_by: admin.discordId });
    if (error) throw new Error(error.message);
    await logActivity(admin, { action: "settings.invite_reward", entityType: "settings", entityId: "invite_reward_yen", entityLabel: "Yen per invite", before: { yen: before }, after: { yen: v } });
    refresh();
    return { ok: true, message: `Invites now earn ${fmt(v)} Yen — already recorded invites keep their amount` };
  });
}

/* ------------------------------ add / edit ------------------------------ */

const AddInput = z.object({
  inviter_id: discordId,
  inviter_name: name,
  invited_id: discordId,
  invited_name: name,
  joined_at: z.string().datetime({ offset: true }).nullable().default(null),
  status: z.enum(["valid", "fake", "left"]).default("valid"),
  notes: z.string().max(1000).default(""),
});
export type AddInviteInput = z.input<typeof AddInput>;

export async function addInvite(raw: AddInviteInput) {
  return action(async () => {
    const admin = await requireAction("invites.manage");
    const input = AddInput.parse(raw);
    if (input.inviter_id === input.invited_id) return { ok: false, error: "Someone can't invite themselves." };
    const db = createServiceClient();
    const { data: existing } = await db.from("invites").select("inviter_name, inviter_id").eq("invited_id", input.invited_id).maybeSingle();
    if (existing) return { ok: false, error: `That member is already recorded as invited by ${existing.inviter_name || existing.inviter_id}.` };
    const [rate, names] = await Promise.all([inviteRewardYen(), nameMap()]);
    const row = {
      ...input,
      inviter_name: input.inviter_name || names.get(input.inviter_id) || "",
      invited_name: input.invited_name || names.get(input.invited_id) || "",
      reward_yen: rate,
      source: "manual" as const,
      created_by: admin.discordId,
    };
    const { data, error } = await db.from("invites").insert(row).select("id").single();
    if (error) throw new Error(error.message);
    await logActivity(admin, {
      action: "invite.added",
      entityType: "invite",
      entityId: data.id,
      entityLabel: `${row.inviter_name || row.inviter_id} → ${row.invited_name || row.invited_id}`,
      after: { inviter: row.inviter_name || row.inviter_id, invited: row.invited_name || row.invited_id, status: row.status, reward_yen: rate },
    });
    refresh();
    return { ok: true, message: `Invite recorded — ${fmt(rate)} Yen to ${row.inviter_name || "the inviter"}` };
  });
}

const UpdateInput = z.object({
  status: z.enum(["valid", "fake", "left"]).optional(),
  notes: z.string().max(1000).optional(),
  reward_yen: z.number().int().min(0).max(1_000_000_000).optional(),
  inviter_id: discordId.optional(),
  inviter_name: name.optional(),
});

export async function updateInvite(id: string, raw: z.input<typeof UpdateInput>) {
  return action(async () => {
    const admin = await requireAction("invites.manage");
    z.string().uuid().parse(id);
    const input = UpdateInput.parse(raw);
    const db = createServiceClient();
    const { data: before } = await db.from("invites").select("*").eq("id", id).maybeSingle();
    if (!before) return { ok: false, error: "Invite not found." };
    if (before.redemption_id && (input.reward_yen !== undefined || input.inviter_id)) return { ok: false, error: "This invite was already redeemed — undo the redemption to change its inviter or reward." };
    if (input.inviter_id && input.inviter_id === before.invited_id) return { ok: false, error: "Someone can't invite themselves." };
    if (input.inviter_id && !input.inviter_name) input.inviter_name = (await nameMap()).get(input.inviter_id) ?? "";
    const { error } = await db.from("invites").update(input).eq("id", id);
    if (error) throw new Error(error.message);
    const changed = Object.fromEntries(Object.entries(input).filter(([k, v]) => JSON.stringify(before[k]) !== JSON.stringify(v)));
    if (Object.keys(changed).length)
      await logActivity(admin, {
        action: "invite.updated",
        entityType: "invite",
        entityId: id,
        entityLabel: `${before.inviter_name || before.inviter_id} → ${before.invited_name || before.invited_id}`,
        before: Object.fromEntries(Object.keys(changed).map((k) => [k, before[k]])),
        after: changed,
      });
    refresh();
    return { ok: true, message: "Invite updated" };
  });
}

export async function deleteInvite(id: string) {
  return action(async () => {
    const admin = await requireAction("invites.manage");
    z.string().uuid().parse(id);
    const db = createServiceClient();
    const { data: before } = await db.from("invites").select("*").eq("id", id).maybeSingle();
    if (!before) return { ok: false, error: "Invite not found." };
    if (before.redemption_id) return { ok: false, error: "This invite was already redeemed — undo the redemption first." };
    const { error } = await db.from("invites").delete().eq("id", id);
    if (error) throw new Error(error.message);
    await logActivity(admin, { action: "invite.deleted", entityType: "invite", entityId: id, entityLabel: `${before.inviter_name || before.inviter_id} → ${before.invited_name || before.invited_id}`, before });
    refresh();
    return { ok: true, message: "Invite removed" };
  });
}

/* ------------------------------ import ------------------------------ */

const ImportInput = z.object({
  inviter_id: discordId,
  rows: z
    .array(z.object({ invited_id: discordId, joined_at: z.string().nullable().optional(), fake: z.boolean().optional() }))
    .min(1, "The file has no members in it")
    .max(5000),
});

/** Import a CSV from Invite Tracker's /exportinvitedlist @user. Duplicates are skipped. */
export async function importInvites(raw: z.input<typeof ImportInput>) {
  return action<{ added: number; skipped: number }>(async () => {
    const admin = await requireAction("invites.manage");
    const input = ImportInput.parse(raw);
    const db = createServiceClient();
    const [rate, names] = await Promise.all([inviteRewardYen(), nameMap()]);
    const ids = [...new Set(input.rows.map((r) => r.invited_id))].filter((id) => id !== input.inviter_id);
    const { data: existing } = await db.from("invites").select("invited_id").in("invited_id", ids);
    const taken = new Set((existing ?? []).map((e) => e.invited_id));
    const seen = new Set<string>();
    const rows = input.rows
      .filter((r) => r.invited_id !== input.inviter_id && !taken.has(r.invited_id) && !seen.has(r.invited_id) && seen.add(r.invited_id))
      .map((r) => {
        const d = r.joined_at ? new Date(r.joined_at) : null;
        return {
          inviter_id: input.inviter_id,
          inviter_name: names.get(input.inviter_id) ?? "",
          invited_id: r.invited_id,
          invited_name: names.get(r.invited_id) ?? "",
          joined_at: d && !isNaN(d.getTime()) ? d.toISOString() : null,
          status: r.fake ? ("fake" as const) : ("valid" as const),
          reward_yen: rate,
          source: "import" as const,
          created_by: admin.discordId,
        };
      });
    if (rows.length) {
      const { error } = await db.from("invites").insert(rows);
      if (error) throw new Error(error.message);
    }
    const skipped = input.rows.length - rows.length;
    await logActivity(admin, {
      action: "invite.imported",
      entityType: "invite",
      entityId: input.inviter_id,
      entityLabel: names.get(input.inviter_id) ?? input.inviter_id,
      after: { added: rows.length, skipped, fake: rows.filter((r) => r.status === "fake").length, reward_yen_each: rate },
    });
    refresh();
    return { ok: true, data: { added: rows.length, skipped }, message: `Imported ${rows.length} invite${rows.length === 1 ? "" : "s"}${skipped ? ` · ${skipped} skipped (already recorded or duplicates)` : ""}` };
  });
}

/* ------------------------------ redeem ------------------------------ */

export async function redeemInvites(inviterId: string, inviteIds: string[], notes: string) {
  return action(async () => {
    const admin = await requireAction("invites.manage");
    discordId.parse(inviterId);
    const ids = z.array(z.string().uuid()).min(1, "Select at least one invite").max(5000).parse(inviteIds);
    const { data: rid, error } = await createServiceClient().rpc("admin_redeem_invites", {
      p_inviter: inviterId,
      p_invite_ids: ids,
      p_notes: z.string().max(1000).parse(notes ?? ""),
      p_by: admin.discordId,
      p_by_name: admin.name,
    });
    if (error) throw new Error(error.message);
    const { data: r } = await createServiceClient().from("invite_redemptions").select("*").eq("id", rid).single();
    await logActivity(admin, {
      action: "invite.redeemed",
      entityType: "invite",
      entityId: inviterId,
      entityLabel: r?.inviter_name || inviterId,
      after: { yen: Number(r?.yen ?? 0), invites: r?.invites_count, notes: r?.notes || undefined },
    });
    refresh();
    return { ok: true, message: `Marked ${r?.invites_count} invite${r?.invites_count === 1 ? "" : "s"} as redeemed — ${fmt(Number(r?.yen ?? 0))} Yen` };
  });
}

export async function undoRedemption(redemptionId: string) {
  return action(async () => {
    const admin = await requireAction("invites.manage");
    z.string().uuid().parse(redemptionId);
    const db = createServiceClient();
    const { data: r } = await db.from("invite_redemptions").select("*").eq("id", redemptionId).maybeSingle();
    if (!r) return { ok: false, error: "Redemption not found." };
    const { error } = await db.from("invite_redemptions").delete().eq("id", redemptionId);
    if (error) throw new Error(error.message);
    await logActivity(admin, { action: "invite.redemption_undone", entityType: "invite", entityId: r.inviter_id, entityLabel: r.inviter_name || r.inviter_id, before: { yen: Number(r.yen), invites: r.invites_count, redeemed_by: r.created_by_name } });
    refresh();
    return { ok: true, message: "Redemption undone — those invites are owed again" };
  });
}

/* ------------------------------ sync from Discord ------------------------------ */

export async function syncFromDiscord() {
  return action<SyncResult>(async () => {
    const admin = await requireAction("invites.manage");
    const r = await syncInvitesFromDiscord(admin);
    if (!r.ok) return { ok: false, error: r.error };
    refresh();
    const { added, withInviter, members } = r.data;
    return {
      ok: true,
      data: r.data,
      message: added
        ? `Added ${added} new invite${added === 1 ? "" : "s"} from Discord`
        : `Up to date — ${withInviter} of ${members} members have an inviter on Discord, all recorded`,
    };
  });
}
