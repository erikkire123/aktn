import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createSessionClient } from "./supabase/server";
import { createServiceClient } from "./supabase/admin";
import { isSupabaseConfigured } from "./supabase/env";
import { ALL_PERMISSIONS, sanitizePermissions, type Permission } from "./permissions";
import type { AdminRole } from "./types";

export interface AdminSession {
  discordId: string;
  name: string;
  avatarUrl: string | null;
  role: AdminRole;
  permissions: Permission[];
}

export type SessionState =
  | { status: "unconfigured" }
  | { status: "signed_out" }
  | { status: "denied"; name: string; discordId: string | null }
  | { status: "ok"; admin: AdminSession };

const ownerIds = () =>
  (process.env.OWNER_DISCORD_IDS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export const isOwnerId = (id: string) => ownerIds().includes(id);

/** Discord user ID from a Supabase user signed in with the Discord provider. */
export function discordIdOf(user: User): string | null {
  const identity = user.identities?.find((i) => i.provider === "discord");
  const id = (identity?.identity_data?.provider_id ?? identity?.identity_data?.sub ?? identity?.id ?? user.user_metadata?.provider_id) as
    | string
    | undefined;
  return id && /^\d{15,21}$/.test(id) ? id : null;
}

export function displayNameOf(user: User) {
  const m = user.user_metadata ?? {};
  return (m.custom_claims?.global_name || m.full_name || m.name || m.user_name || "Admin") as string;
}

export const getSessionState = cache(async (): Promise<SessionState> => {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return { status: "unconfigured" };

  const supabase = await createSessionClient();
  // getUser() validates the JWT with Supabase — never trust getSession() alone server-side.
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return { status: "signed_out" };

  const user = data.user;
  const discordId = discordIdOf(user);
  const name = displayNameOf(user);
  const avatarUrl = (user.user_metadata?.avatar_url as string | undefined) ?? null;
  if (!discordId) return { status: "denied", name, discordId: null };

  if (isOwnerId(discordId)) {
    return {
      status: "ok",
      admin: { discordId, name, avatarUrl, role: "owner", permissions: [...ALL_PERMISSIONS, "access.manage"] },
    };
  }

  const { data: row } = await createServiceClient()
    .from("admin_users")
    .select("role, permissions, is_active, display_name")
    .eq("discord_id", discordId)
    .maybeSingle();

  if (!row || !row.is_active) return { status: "denied", name, discordId };

  return {
    status: "ok",
    admin: {
      discordId,
      name: row.display_name || name,
      avatarUrl,
      role: row.role,
      permissions: sanitizePermissions(row.role, row.permissions ?? []),
    },
  };
});

export const can = (admin: AdminSession, p: Permission) => admin.role === "owner" || admin.permissions.includes(p);

/** For server components: redirect away if the caller lacks access. */
export async function requirePage(p?: Permission): Promise<AdminSession> {
  const s = await getSessionState();
  if (s.status !== "ok") redirect("/admin/login");
  if (p && !can(s.admin, p)) redirect("/admin?denied=1");
  return s.admin;
}

export class AuthError extends Error {}

/** For server actions: throws AuthError (caught by `action()` wrapper). */
export async function requireAction(p: Permission): Promise<AdminSession> {
  const s = await getSessionState();
  if (s.status !== "ok") throw new AuthError("You are not signed in as an administrator.");
  if (!can(s.admin, p)) throw new AuthError("You don't have permission to do that.");
  return s.admin;
}
