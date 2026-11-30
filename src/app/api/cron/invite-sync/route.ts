import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { syncInvitesFromDiscord } from "@/lib/invite-sync";

export const dynamic = "force-dynamic";

/** Daily automatic sync (vercel.json cron). Vercel sends `Authorization: Bearer $CRON_SECRET`. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  const r = await syncInvitesFromDiscord({ discordId: "system", name: "Auto sync", avatarUrl: null, role: "owner", permissions: [] });
  if (r.ok) {
    revalidatePath("/admin/invites", "layout");
    revalidatePath("/admin/members");
    revalidatePath("/admin");
  }
  return NextResponse.json(r, { status: r.ok ? 200 : 502 });
}
