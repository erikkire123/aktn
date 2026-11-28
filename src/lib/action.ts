import "server-only";
import { ZodError } from "zod";
import { AuthError } from "./auth";
import type { ActionResult } from "./types";

/** Wraps a server action body: converts thrown errors into a typed result for toasts. */
export async function action<T>(fn: () => Promise<ActionResult<T> | void>): Promise<ActionResult<T>> {
  try {
    return (await fn()) ?? { ok: true };
  } catch (e) {
    if (e instanceof AuthError) return { ok: false, error: e.message };
    if (e instanceof ZodError) return { ok: false, error: e.issues[0]?.message ?? "Invalid input" };
    if (e && typeof e === "object" && "digest" in e && String((e as { digest?: string }).digest).startsWith("NEXT_")) throw e;
    const msg = e instanceof Error ? e.message : "Something went wrong";
    console.error("[action]", msg);
    return { ok: false, error: friendlyDbError(msg) };
  }
}

function friendlyDbError(msg: string) {
  if (msg.includes("customers_roblox_username_key")) return "A customer with that Roblox username already exists.";
  if (msg.includes("customers_roblox_user_id_key")) return "A customer with that Roblox user ID already exists.";
  if (msg.includes("customers_discord_id_key")) return "A customer with that Discord ID already exists.";
  if (msg.includes("categories_slug_key")) return "A category with that slug already exists.";
  if (msg.includes("violates foreign key constraint") && msg.includes("products")) return "This category still has products.";
  if (msg.includes("violates foreign key constraint") && msg.includes("orders")) return "This customer has orders and can't be deleted.";
  if (msg.includes("append-only")) return "Activity logs can't be modified.";
  return msg;
}
