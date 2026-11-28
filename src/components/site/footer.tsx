import Link from "next/link";
import { DISCORD } from "@/lib/config";
import { DiscordIcon } from "./discord-icon";
import { NAV } from "@/lib/nav";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-white/[0.06]">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="display text-lg font-bold tracking-[-0.02em]">
            AKTN <span className="text-crimson">STORE</span>
          </p>
          <p className="mt-2 max-w-xs text-[13px] leading-relaxed text-silver-dim">Yen, crates and exclusive items for Revengers X. Every order is handled by our team in a Discord ticket.</p>
        </div>
        <div>
          <p className="mb-3 text-[13px] font-medium text-paper">Store</p>
          <ul className="space-y-2 text-[13px] text-silver-dim">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="transition-colors hover:text-paper">
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/how-to-buy" className="transition-colors hover:text-paper">
                How to buy
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-[13px] font-medium text-paper">Community</p>
          <ul className="space-y-2 text-[13px] text-silver-dim">
            <li>
              <a href={DISCORD.primary} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 transition-colors hover:text-paper">
                <DiscordIcon className="size-3.5" /> discord.gg/aktn
              </a>
            </li>
            <li>
              <a href={DISCORD.fallback} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-paper">
                Backup invite
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2 px-5 pb-10 text-[12px] text-white/30">
        <p>© {new Date().getFullYear()} AKTN STORE</p>
        <p>Not affiliated with Roblox Corporation or Revengers X.</p>
      </div>
    </footer>
  );
}
