import type { AdminRole } from "./types";

export const PERMISSIONS = {
  "orders.view": "View orders",
  "orders.manage": "Create & edit orders, change status",
  "orders.delete": "Delete orders",
  "customers.view": "View customers",
  "customers.manage": "Add & edit customers, notes, leaderboard visibility",
  "customers.delete": "Delete customers without orders",
  "products.manage": "Manage products, prices, stock & categories",
  "staff.manage": "Manage public team page",
  "testimonials.manage": "Manage testimonials",
  "logs.view": "View activity log",
  "invites.manage": "Invite tracker & member directory (add, import, redeem)",
} as const;

export type Permission = keyof typeof PERMISSIONS | "access.manage";
export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as (keyof typeof PERMISSIONS)[];

/** Moderators can only ever hold a subset of order/customer permissions. */
export const MODERATOR_ALLOWED: Permission[] = ["orders.view", "orders.manage", "customers.view", "customers.manage", "invites.manage"];
export const MODERATOR_DEFAULT: Permission[] = ["orders.view", "orders.manage", "customers.view", "customers.manage"];
export const ADMINISTRATOR_DEFAULT: Permission[] = ALL_PERMISSIONS.filter((p) => p !== "orders.delete" && p !== "customers.delete");

export function sanitizePermissions(role: Exclude<AdminRole, "owner">, perms: string[]): Permission[] {
  const valid = perms.filter((p): p is Permission => p in PERMISSIONS);
  const allowed = role === "moderator" ? valid.filter((p) => MODERATOR_ALLOWED.includes(p)) : valid;
  return Array.from(new Set(allowed));
}
