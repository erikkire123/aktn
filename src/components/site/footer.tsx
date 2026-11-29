import Link from "next/link";
import { DISCORD } from "@/lib/config";
import { INFO_SECTIONS, NAV } from "@/lib/nav";
import { DiscordIcon } from "./discord-icon";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-white/[0.06]">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-10 px-5 py-12 sm:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="col-span-2 sm:col-span-1">
          <p className="display text-lg font-extrabold tracking-[-0.03em]">
            AKTN <span className="text-crimson">STORE</span>
          </p>
          <p className="mt-2 max-w-xs text-[13px] leading-relaxed text-silver-dim">Yen, crates and exclusive items for Revengers X. Every order is handled by our team in a Discord ticket.</p>
        </div>
        <FooterList title="Store" links={NAV.map((n) => ({ href: n.href, label: n.label }))} />
        <FooterList title="Info" links={INFO_SECTIONS.map((s) => ({ href: `/info#${s.id}`, label: s.label }))} />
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

function FooterList({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <p className="mb-3 text-[13px] font-medium text-paper">{title}</p>
      <ul className="space-y-2 text-[13px] text-silver-dim">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="transition-colors hover:text-paper">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
