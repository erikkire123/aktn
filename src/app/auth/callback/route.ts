import { NextResponse, type NextRequest } from "next/server";
import { logActivity } from "@/lib/audit";
import { getSessionState } from "@/lib/auth";
import { discordIdOf } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";

/** Discord OAuth callback for both customers (→ /account) and staff (→ /admin). */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/account";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/account";
  const adminFlow = next.startsWith("/admin");
  const fail = (reason: string) => NextResponse.redirect(`${origin}${adminFlow ? "/admin/login" : "/account"}?error=${reason}`);

  if (!code) return fail("missing_code");
  const supabase = await createSessionClient();
  const { data: session, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return fail("oauth");

  // Keep the customer's Discord username current so /u/<discord name> works.
  const user = session.user;
  const discordId = user ? discordIdOf(user) : null;
  const uname = typeof user?.user_metadata?.name === "string" ? user.user_metadata.name.replace(/#0$/, "") : null;
  if (discordId && uname && /^[\w.]{2,32}$/.test(uname)) {
    await createServiceClient().from("customers").update({ discord_username: uname }).eq("discord_id", discordId).then(() => undefined, () => undefined);
  }

  if (adminFlow) {
    const state = await getSessionState();
    if (state.status !== "ok") return NextResponse.redirect(`${origin}/admin/login`);
    await logActivity(state.admin, { action: "admin.signed_in", entityType: "admin", entityId: state.admin.discordId, entityLabel: state.admin.name });
  }
  return NextResponse.redirect(`${origin}${next}`);
}
