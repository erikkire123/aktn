"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { action } from "@/lib/action";
import { logActivity } from "@/lib/audit";
import { requireAction } from "@/lib/auth";
import { fetchGuildRoles } from "@/lib/discord";
import { createServiceClient } from "@/lib/supabase/admin";
import { getShownRoleIds } from "@/lib/viewer";

export async function saveCustomerRoles(ids: string[]) {
  return action(async () => {
    const admin = await requireAction("staff.manage");
    const parsed = z.array(z.string().regex(/^\d{15,21}$/)).max(25).parse(ids);
    const roles = await fetchGuildRoles();
    const valid = parsed.filter((id) => roles.some((r) => r.id === id));
    const before = await getShownRoleIds();
    const { error } = await createServiceClient()
      .from("store_settings")
      .upsert({ key: "customer_roles", value: valid, updated_at: new Date().toISOString(), updated_by: admin.discordId });
    if (error) throw new Error(error.message);
    const name = (id: string) => roles.find((r) => r.id === id)?.name ?? id;
    await logActivity(admin, {
      action: "settings.customer_roles",
      entityType: "settings",
      entityId: "customer_roles",
      entityLabel: "Roles shown on profiles",
      before: { roles: before.map(name).join(", ") || "none" },
      after: { roles: valid.map(name).join(", ") || "none" },
    });
    revalidatePath("/", "layout");
    return { ok: true, message: "Profile roles saved" };
  });
}
