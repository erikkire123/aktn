"use client";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DiscordIcon } from "@/components/site/discord-icon";
import { Button } from "@/components/ui/button";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { signOut } from "../../_actions/session";

export function LoginCard({ state, name, discordId, error }: { state: "unconfigured" | "signed_out" | "denied"; name?: string; discordId?: string | null; error?: string }) {
  const [loading, setLoading] = useState(false);

  const signIn = async () => {
    setLoading(true);
    const supabase = createBrowserSupabase();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=/admin`, scopes: "identify" },
    });
    if (error) setLoading(false);
  };

  return (
    <div className="glass-strong w-full max-w-sm rounded-3xl p-8 text-center">
      <p className="display text-xl font-bold tracking-[-0.02em]">
        AKTN <span className="text-crimson">STORE</span>
      </p>
      <p className="mt-1 text-[13px] text-silver-dim">Staff panel — private</p>

      {state === "unconfigured" && (
        <div className="mt-8 rounded-2xl border border-amber-300/20 bg-amber-300/[0.06] p-4 text-left text-[13px] leading-relaxed text-amber-100">
          Supabase isn&apos;t configured yet. Add the values from <code className="text-amber-50">.env.example</code> to your environment and follow the setup guide in the README.
        </div>
      )}

      {state === "denied" && (
        <div className="mt-8 space-y-4">
          <div className="rounded-2xl border border-red-400/20 bg-red-500/[0.07] p-4 text-left text-[13px] leading-relaxed text-red-100">
            <ShieldAlert className="mb-2 size-5 text-red-300" />
            {name ? <strong>{name}</strong> : "This account"} isn&apos;t on the staff allowlist.
            {discordId && (
              <span className="mt-1 block text-red-200/70">
                Discord ID: <span className="font-mono">{discordId}</span> — ask the owner to grant access.
              </span>
            )}
          </div>
          <form action={signOut}>
            <Button variant="secondary" className="w-full">
              Sign out
            </Button>
          </form>
        </div>
      )}

      {state === "signed_out" && (
        <div className="mt-8">
          {error && <p className="mb-4 text-[13px] text-red-300">Sign-in didn&apos;t complete. Please try again.</p>}
          <Button onClick={signIn} loading={loading} size="lg" className="w-full !bg-[#5865F2] hover:!bg-[#6d78f5] !shadow-none">
            {!loading && <DiscordIcon className="size-5" />} Continue with Discord
          </Button>
          <p className="mt-4 flex items-center justify-center gap-1.5 text-[12px] text-silver-dim">
            <ShieldCheck className="size-3.5" /> Only approved staff accounts can sign in.
          </p>
        </div>
      )}

      {process.env.NEXT_PUBLIC_SITE_MODE === "public" && (
        <Link href="/" className="mt-8 inline-block text-[12px] text-silver-dim hover:text-paper">
          Back to the store
        </Link>
      )}
    </div>
  );
}
