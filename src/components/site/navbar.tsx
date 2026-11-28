"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { DISCORD } from "@/lib/config";
import { cn } from "@/lib/format";
import { NAV } from "@/lib/nav";
import { buttonClass } from "../ui/button";
import { DiscordIcon } from "./discord-icon";
import { OrderSlipButton } from "./order-slip";


export function Navbar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => setOpen(false), [path]);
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
          scrolled || open ? "glass-strong" : "border border-transparent",
        )}
        aria-label="Main"
      >
        <Link href="/" className="display mr-2 flex items-center gap-2 text-[15px] font-bold tracking-[-0.02em]" aria-label="AKTN STORE home">
          <span className="text-paper">AKTN</span>
          <span className="text-crimson">STORE</span>
        </Link>
        <ul className="hidden flex-1 items-center justify-center gap-0.5 lg:flex">
          {NAV.map((n) => {
            const active = path.startsWith(n.href);
            return (
              <li key={n.href}>
                <Link
                  href={n.href}
                  className={cn("relative rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors", active ? "text-paper" : "text-silver-dim hover:text-paper")}
                >
                  {active && <motion.span layoutId="nav-active" className="absolute inset-0 -z-10 rounded-full bg-white/[0.07]" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                  {n.label}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <OrderSlipButton />
          <span className="hidden sm:block">
            <a href={DISCORD.primary} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "sm")}>
              <DiscordIcon className="size-4" /> Join Discord
            </a>
          </span>
          <button onClick={() => setOpen((o) => !o)} className="inline-flex size-9 items-center justify-center rounded-full text-silver hover:bg-white/5 lg:hidden" aria-label="Menu" aria-expanded={open}>
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}
            className="glass-strong mx-auto mt-2 max-w-6xl rounded-3xl p-2 lg:hidden"
          >
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={cn("block rounded-2xl px-4 py-3 text-[15px] font-medium", path.startsWith(n.href) ? "bg-white/[0.06] text-paper" : "text-silver")}>
                {n.label}
              </Link>
            ))}
            <a href={DISCORD.primary} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "lg", "mt-2 w-full")}>
              <DiscordIcon className="size-4" /> Join Discord
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
