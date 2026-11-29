import { NextResponse } from "next/server";
import { getViewer } from "@/lib/viewer";

export const dynamic = "force-dynamic";

/** Minimal info about the signed-in visitor for the navbar and order slip. */
export async function GET() {
  const v = await getViewer().catch(() => null);
  const body = v
    ? {
        signedIn: true as const,
        name: v.name,
        username: v.username,
        avatarUrl: v.avatarUrl,
        isAdmin: v.isAdmin,
        rank: v.rank && v.rank.discount > 0 ? { name: v.rank.name, discount: v.rank.discount } : null,
        robloxUsername: v.customer?.roblox_username ?? null,
      }
    : { signedIn: false as const };
  return NextResponse.json(body, { headers: { "Cache-Control": "private, no-store" } });
}
