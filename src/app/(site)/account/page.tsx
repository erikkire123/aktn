import { ShieldCheck } from "lucide-react";
import { redirect } from "next/navigation";
import { LoginButton } from "@/components/site/login-button";
import { getViewer } from "@/lib/viewer";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

/** Logged in → your public profile. Logged out → log in. */
export default async function AccountPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const viewer = await getViewer();
  const handle = viewer ? (viewer.username ?? viewer.customer?.roblox_username) : null;
  if (handle) redirect(`/u/${encodeURIComponent(handle)}`);
  const { error } = await searchParams;

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center text-center">
      <h1 className="display text-silver-gradient text-[44px] font-semibold leading-tight">Your profile</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-silver">Log in with Discord to get your own profile page — your roles, badges, rank, discount and every order you&apos;ve placed with AKTN Store.</p>
      {error && <p className="mt-4 text-[13px] text-red-300">Login didn&apos;t complete. Please try again.</p>}
      <LoginButton className="mt-8" />
      <p className="mt-4 flex items-center gap-1.5 text-[12px] text-silver-dim">
        <ShieldCheck className="size-3.5" /> We only read your Discord name, avatar and ID.
      </p>
    </div>
  );
}
