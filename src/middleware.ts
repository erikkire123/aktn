import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * 1. Private mode (default): the whole site is staff-only. Every page outside
 *    /admin and /auth redirects to /admin, which asks for a staff Discord login.
 *    Set SITE_MODE=public to bring the public storefront back.
 * 2. Refreshes the Supabase session on panel/auth routes. Real authorisation
 *    (allowlist + permissions) is enforced server-side in lib/auth.ts.
 */
export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const isPanel = path.startsWith("/admin") || path.startsWith("/auth");
  const publicSite = process.env.SITE_MODE === "public";
  if (path.startsWith("/api/cron/")) return NextResponse.next(); // guarded by CRON_SECRET

  if (!publicSite && !isPanel) {
    const to = request.nextUrl.clone();
    to.pathname = "/admin";
    to.search = "";
    return NextResponse.redirect(to);
  }
  if (!isPanel && !path.startsWith("/account") && path !== "/api/me") return NextResponse.next();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  if (!data.user && path.startsWith("/admin") && !path.startsWith("/admin/login")) {
    const login = request.nextUrl.clone();
    login.pathname = "/admin/login";
    login.search = "";
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|icon\\.png|og\\.jpg|banner\\.webp|robots\\.txt).*)"],
};
