"use server";
import { refreshPublic } from "@/lib/refresh";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { action } from "@/lib/action";
import { diff, logActivity } from "@/lib/audit";
import { requireAction } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/admin";
import type { Customer } from "@/lib/types";

const empty = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

const CustomerInput = z.object({
  roblox_username: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_]{3,20}$/, "Roblox usernames are 3–20 letters, numbers or underscores"),
  roblox_user_id: z.preprocess(empty, z.coerce.number().int().positive("Roblox user ID must be a positive number").nullable()),
  discord_username: z.preprocess(empty, z.string().trim().min(2).max(40).nullable()),
  discord_id: z.preprocess(empty, z.string().trim().regex(/^\d{15,21}$/, "Discord IDs are 15–21 digits").nullable()),
  notes: z.string().max(4000).default(""),
  hide_from_leaderboard: z.boolean().default(false),
});
export type CustomerInput = z.input<typeof CustomerInput>;

export async function createCustomer(raw: CustomerInput) {
  return action<{ id: string; roblox_username: string }>(async () => {
    const admin = await requireAction("customers.manage");
    const input = CustomerInput.parse(raw);
    const { data, error } = await createServiceClient().from("customers").insert(input).select("id, roblox_username").single();
    if (error) throw new Error(error.message);
    await logActivity(admin, { action: "customer.created", entityType: "customer", entityId: data.id, entityLabel: data.roblox_username, after: input });
    revalidatePath("/admin/customers");
    return { ok: true, data, message: `${data.roblox_username} added` };
  });
}

export async function updateCustomer(id: string, raw: Partial<CustomerInput>) {
  return action(async () => {
    const admin = await requireAction("customers.manage");
    z.string().uuid().parse(id);
    const input = CustomerInput.partial().parse(raw);
    const db = createServiceClient();
    const { data: before } = await db.from("customers").select("*").eq("id", id).maybeSingle();
    if (!before) return { ok: false, error: "Customer not found." };
    const d = diff(before as Customer & Record<string, unknown>, input);
    if (!d.changed) return { ok: true, message: "No changes" };
    const { error } = await db.from("customers").update(input).eq("id", id);
    if (error) throw new Error(error.message);
    const action =
      Object.keys(d.after).length === 1 && "hide_from_leaderboard" in d.after
        ? input.hide_from_leaderboard
          ? "customer.hidden_from_leaderboard"
          : "customer.shown_on_leaderboard"
        : Object.keys(d.after).length === 1 && "notes" in d.after
          ? "customer.notes_updated"
          : "customer.updated";
    await logActivity(admin, { action, entityType: "customer", entityId: id, entityLabel: input.roblox_username ?? before.roblox_username, before: d.before, after: d.after });
    refreshPublic();
    return { ok: true, message: "Customer saved" };
  });
}

export async function deleteCustomer(id: string) {
  return action(async () => {
    const admin = await requireAction("customers.delete");
    z.string().uuid().parse(id);
    const db = createServiceClient();
    const { count } = await db.from("orders").select("id", { count: "exact", head: true }).eq("customer_id", id);
    if (count) return { ok: false, error: `This customer has ${count} order${count === 1 ? "" : "s"}. Delete or reassign them first.` };
    const { data: before } = await db.from("customers").select("*").eq("id", id).maybeSingle();
    if (!before) return { ok: false, error: "Customer not found." };
    const { error } = await db.from("customers").delete().eq("id", id);
    if (error) throw new Error(error.message);
    await logActivity(admin, { action: "customer.deleted", entityType: "customer", entityId: id, entityLabel: before.roblox_username, before });
    refreshPublic();
    return { ok: true, message: `${before.roblox_username} deleted` };
  });
}

/** Optional helper: look up a Roblox user ID from a username via Roblox's public API. */
export async function lookupRobloxId(username: string) {
  return action<{ id: number; name: string }>(async () => {
    await requireAction("customers.manage");
    const u = z.string().regex(/^[A-Za-z0-9_]{3,20}$/).parse(username.trim());
    const res = await fetch("https://users.roblox.com/v1/usernames/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usernames: [u], excludeBannedUsers: false }),
      cache: "no-store",
    });
    if (!res.ok) return { ok: false, error: "Roblox lookup is unavailable right now." };
    const json = (await res.json()) as { data: { id: number; name: string }[] };
    const hit = json.data[0];
    if (!hit) return { ok: false, error: `No Roblox user named ${u}.` };
    return { ok: true, data: { id: hit.id, name: hit.name } };
  });
}
