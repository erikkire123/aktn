"use client";
import { useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { Button } from "../ui/button";
import { DiscordIcon } from "./discord-icon";

export function useDiscordLogin(next = "/account") {
  const [loading, setLoading] = useState(false);
  const login = async () => {
    setLoading(true);
    const { error } = await createBrowserSupabase().auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`, scopes: "identify" },
    });
    if (error) setLoading(false);
  };
  return { login, loading };
}

export function LoginButton({ size = "lg", className }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const { login, loading } = useDiscordLogin();
  return (
    <Button size={size} onClick={login} loading={loading} className={`!bg-[#5865F2] !shadow-[0_10px_40px_-12px_rgb(88_101_242/0.7)] hover:!bg-[#6d78f5] ${className ?? ""}`}>
      {!loading && <DiscordIcon className="size-5" />} Log in with Discord
    </Button>
  );
}
