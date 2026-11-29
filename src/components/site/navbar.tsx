"use client";
import { motion } from "framer-motion";
import { Gift, House, Info, Store, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { DISCORD } from "@/lib/config";
import { cn } from "@/lib/format";
import { NAV } from "@/lib/nav";
import { buttonClass } from "../ui/button";
import { DiscordIcon } from "./discord-icon";
import { useDiscordLogin } from "./login-button";
import { useMe } from "./me";
import { OrderSlipButton } from "./order-slip";
import { Avatar } from "../ui/primitives";

export function Navbar() {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3">
      <nav
        className={cn(
          "mx-auto flex h-14 max-w-6xl items-center gap-2 rounded-full px-2.5 pl-5 transition-[background,border-color,box-shadow] duration-500",
          scrolled ? "glass-strong" : "border border-transparent",
        )}
        aria-label="Main"
      >
        <Link href="/" className="display mr-2 flex items-center gap-1.5 text-[16px] font-extrabold tracking-[-0.03em]" aria-label="AKTN STORE home">
          <span className="text-paper">AKTN</span>
          <span className="text-crimson">STORE</span>
        </Link>
        <ul className="hidden flex-1 items-center justify-center gap-0.5 md:flex">
          {NAV.map((n) => {
            const active = path.startsWith(n.href) || (n.href === "/community" && (path.startsWith("/u/") || path.startsWith("/leaderboard")));
            return (
              <li key={n.href}>
                <Link
                  href={n.href}
                  className={cn("relative rounded-full px-3.5 py-1.5 text-[13.5px] font-medium transition-colors", active ? "text-paper" : "text-silver-dim hover:text-paper")}
                >
                  {active && <motion.span layoutId="nav-active" className="absolute inset-0 -z-10 rounded-full bg-white/[0.08]" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                  {n.label}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <OrderSlipButton />
          <AccountButton />
          <a href={DISCORD.primary} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "sm", "!px-3 sm:!px-3.5")} aria-label="Join Discord">
            <DiscordIcon className="size-4" />
            <span className="hidden sm:inline">Join Discord</span>
          </a>
        </div>
      </nav>
    </header>
  );
}

const TABS = [
  { href: "/", label: "Home", icon: House },
  { href: "/marketplace", label: "Shop", icon: Store },
  { href: "/community", label: "Community", icon: Users },
  { href: "/rewards", label: "Rewards", icon: Gift },
  { href: "/info", label: "Info", icon: Info },
];

/** iPhone-style tab bar, phones only. */
export function TabBar() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(10px,env(safe-area-inset-bottom))] md:hidden" aria-label="Sections">
      <ul className="glass-strong mx-auto flex max-w-md items-stretch justify-between rounded-[22px] px-1.5 py-1.5">
        {TABS.map((t) => {
          const active = t.href === "/" ? path === "/" : path.startsWith(t.href) || (t.href === "/community" && (path.startsWith("/u/") || path.startsWith("/leaderboard")));
          return (
            <li key={t.href} className="flex-1">
              <Link href={t.href} className={cn("relative flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[10.5px] font-medium transition-colors", active ? "text-paper" : "text-silver-dim")} aria-current={active ? "page" : undefined}>
                {active && <motion.span layoutId="tab-active" className="absolute inset-0 -z-10 rounded-2xl bg-white/[0.08]" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                <t.icon className={cn("size-[19px]", active && "text-crimson-bright")} strokeWidth={active ? 2.2 : 1.8} />
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}


function AccountButton() {
  const me = useMe();
  const { login, loading } = useDiscordLogin();
  if (me === null) return <span className="size-9" aria-hidden />;
  if (me.signedIn)
    return (
      <Link href={me.username ? `/u/${encodeURIComponent(me.username)}` : "/account"} className="inline-flex size-9 shrink-0 items-center justify-center rounded-full transition hover:bg-white/[0.06] hover:ring-2 hover:ring-white/20" aria-label="Your profile" title={me.name}>
        <Avatar src={me.avatarUrl} name={me.name} size={32} />
      </Link>
    );
  return (
    <button onClick={login} disabled={loading} className="h-8 rounded-full px-3 text-[13px] font-medium text-silver transition hover:bg-white/[0.06] hover:text-paper disabled:opacity-50">
      {loading ? "…" : "Log in"}
    </button>
  );
}
