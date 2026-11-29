import { redirect } from "next/navigation";
import { getSessionState } from "@/lib/auth";
import { LoginCard } from "./login-card";

export const dynamic = "force-dynamic";
export const metadata = { title: { absolute: "AKTN Store Panel" }, robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const state = await getSessionState();
  if (state.status === "ok") redirect("/admin");
  const { error } = await searchParams;
  return (
    <div className="ambient grain flex min-h-dvh items-center justify-center p-4">
      <LoginCard state={state.status} name={state.status === "denied" ? state.name : undefined} discordId={state.status === "denied" ? state.discordId : undefined} error={error} />
    </div>
  );
}
