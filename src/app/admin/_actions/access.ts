"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { action } from "@/lib/action";
import { diff, logActivity } from "@/lib/audit";
import { isOwnerId, requireAction } from "@/lib/auth";
import { sanitizePermissions } from "@/lib/permissions";
import { createServiceClient } from "@/lib/supabase/admin";

const AdminInput = z.object({
  discord_id: z.string().trim().regex(/^\d{15,21}$/, "Discord IDs are 15–21 digits"),
  display_name: z.string().trim().min(1, "Name is required").max(40),
  role: z.enum(["administrator", "moderator"]),
  permissions: z.array(z.string()).max(30),
  is_active: z.boolean().default(true),
});
export type AdminInput = z.input<typeof AdminInput>;

/** Owner only. Owners themselves are configured via OWNER_DISCORD_IDS and can't be edited here. */
export async function saveAdmin(isNew: boolean, raw: AdminInput) {
  return action(async () => {
    const owner = await requireAction("access.manage");
    const input = AdminInput.parse(raw);
    if (isOwnerId(input.discord_id)) return { ok: false, error: "That account is an owner (set in OWNER_DISCORD_IDS) and already has full access." };
    const row = { ...input, permissions: sanitizePermissions(input.role, input.permissions) };
    const db = createServiceClient();
    if (isNew) {
      const { data: exists } = await db.from("admin_users").select("discord_id").eq("discord_id", row.discord_id).maybeSingle();
      if (exists) return { ok: false, error: "That Discord account already has access." };
      const { error } = await db.from("admin_users").insert({ ...row, added_by: owner.discordId });
      if (error) throw new Error(error.message);
      await logActivity(owner, { action: "admin.added", entityType: "admin", entityId: row.discord_id, entityLabel: row.display_name, after: row });
    } else {
      const { data: before } = await db.from("admin_users").select("*").eq("discord_id", row.discord_id).maybeSingle();
      if (!before) return { ok: false, error: "Admin not found." };
      const d = diff(before, row);
      if (!d.changed) return { ok: true, message: "No changes" };
      const { error } = await db.from("admin_users").update(row).eq("discord_id", row.discord_id);
      if (error) throw new Error(error.message);
      const action = "permissions" in d.after || "role" in d.after ? "admin.permissions_changed" : "is_active" in d.after ? (row.is_active ? "admin.reactivated" : "admin.suspended") : "admin.updated";
      await logActivity(owner, { action, entityType: "admin", entityId: row.discord_id, entityLabel: row.display_name, before: d.before, after: d.after });
    }
    revalidatePath("/admin", "layout");
    return { ok: true, message: isNew ? `${row.display_name} can now sign in` : "Access updated" };
  });
}

export async function removeAdmin(discordId: string) {
  return action(async () => {
    const owner = await requireAction("access.manage");
    const db = createServiceClient();
    const { data: before } = await db.from("admin_users").select("*").eq("discord_id", z.string().regex(/^\d{15,21}$/).parse(discordId)).maybeSingle();
    if (!before) return { ok: false, error: "Admin not found." };
    const { error } = await db.from("admin_users").delete().eq("discord_id", discordId);
    if (error) throw new Error(error.message);
    await logActivity(owner, { action: "admin.removed", entityType: "admin", entityId: discordId, entityLabel: before.display_name, before });
    revalidatePath("/admin", "layout");
    return { ok: true, message: `${before.display_name}'s access removed` };
  });
}
