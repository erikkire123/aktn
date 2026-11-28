import { NextResponse, type NextRequest } from "next/server";
import { logActivity } from "@/lib/audit";
import { getSessionState } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/admin";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/admin";

  if (!code) return NextResponse.redirect(`${origin}/admin/login?error=missing_code`);

  const supabase = await createSessionClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(`${origin}/admin/login?error=oauth`);

  const state = await getSessionState();
  if (state.status === "ok") {
    await logActivity(state.admin, { action: "admin.signed_in", entityType: "admin", entityId: state.admin.discordId, entityLabel: state.admin.name });
    return NextResponse.redirect(`${origin}${next}`);
  }
  return NextResponse.redirect(`${origin}/admin/login`);
}
