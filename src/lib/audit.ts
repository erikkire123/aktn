import "server-only";
import { createServiceClient } from "./supabase/admin";
import type { AdminSession } from "./auth";

type EntityType = "order" | "customer" | "product" | "category" | "staff" | "testimonial" | "admin" | "system" | "settings" | "invite";

export async function logActivity(
  admin: AdminSession,
  entry: {
    action: string;
    entityType: EntityType;
    entityId?: string | null;
    entityLabel?: string | null;
    before?: Record<string, unknown> | null;
    after?: Record<string, unknown> | null;
  },
) {
  const { error } = await createServiceClient()
    .from("activity_logs")
    .insert({
      action: entry.action,
      actor_discord_id: admin.discordId,
      actor_name: admin.name,
      entity_type: entry.entityType,
      entity_id: entry.entityId ?? null,
      entity_label: entry.entityLabel ?? null,
      before: entry.before ?? null,
      after: entry.after ?? null,
    });
  if (error) console.error("[audit] failed to write log", error.message);
}

/** Keep only the keys whose values changed — makes log diffs readable. */
export function diff<T extends Record<string, unknown>>(before: T, after: Partial<T>) {
  const b: Record<string, unknown> = {};
  const a: Record<string, unknown> = {};
  for (const k of Object.keys(after)) {
    if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) {
      b[k] = before[k];
      a[k] = after[k];
    }
  }
  return { before: b, after: a, changed: Object.keys(a).length > 0 };
}
