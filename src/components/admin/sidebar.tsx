"use client";
import { Activity, BadgeCheck, Boxes, Gift, KeyRound, Contact, LayoutGrid, LogOut, MessageSquareQuote, Receipt, Store, Users, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/format";
import type { Permission } from "@/lib/permissions";
import type { AdminRole } from "@/lib/types";
import { Avatar } from "../ui/primitives";
import { signOut } from "@/app/admin/_actions/session";

const ITEMS: { href: string; label: string; icon: typeof Store; perm?: Permission }[] = [
  { href: "/admin", label: "Overview", icon: LayoutGrid },
  { href: "/admin/orders", label: "Orders", icon: Receipt, perm: "orders.view" },
  { href: "/admin/customers", label: "Customers", icon: Users, perm: "customers.view" },
  { href: "/admin/invites", label: "Invite rewards", icon: Gift, perm: "invites.manage" },
  { href: "/admin/members", label: "Members", icon: Contact, perm: "invites.manage" },
  { href: "/admin/products", label: "Products", icon: Boxes, perm: "products.manage" },
  { href: "/admin/team", label: "Team page", icon: UsersRound, perm: "staff.manage" },
  { href: "/admin/testimonials", label: "Testimonials", icon: MessageSquareQuote, perm: "testimonials.manage" },
  { href: "/admin/discord", label: "Discord roles", icon: BadgeCheck, perm: "staff.manage" },
  { href: "/admin/activity", label: "Activity log", icon: Activity, perm: "logs.view" },
  { href: "/admin/access", label: "Staff access", icon: KeyRound, perm: "access.manage" },
];

const ROLE_LABEL: Record<AdminRole, string> = { owner: "Owner", administrator: "Administrator", moderator: "Moderator" };

export function Sidebar({ name, avatar, role, permissions }: { name: string; avatar: string | null; role: AdminRole; permissions: Permission[] }) {
  const path = usePathname();
  const items = ITEMS.filter((i) => !i.perm || role === "owner" || permissions.includes(i.perm));
  const isActive = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));

  return (
    <>
      {/* desktop */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-white/[0.06] bg-black/20 px-3 py-5 lg:flex">
        <Link href="/admin" className="display px-3 text-[15px] font-bold tracking-[-0.02em]">
          AKTN <span className="text-crimson">STORE</span>
          <span className="ml-2 align-middle text-[11px] font-medium tracking-normal text-silver-dim">Dashboard</span>
        </Link>
        <nav className="mt-7 flex-1 space-y-0.5" aria-label="Dashboard">
          {items.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] font-medium transition-colors",
                isActive(i.href) ? "bg-white/[0.07] text-paper shadow-[inset_0_1px_0_rgb(255_255_255/0.05)]" : "text-silver-dim hover:bg-white/[0.03] hover:text-paper",
              )}
            >
              <i.icon className={cn("size-4", isActive(i.href) && "text-crimson-bright")} />
              {i.label}
            </Link>
          ))}
        </nav>
        {process.env.NEXT_PUBLIC_SITE_MODE === "public" && (
          <Link href="/" target="_blank" className="mb-3 flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] text-silver-dim hover:text-paper">
            <Store className="size-4" /> View store
          </Link>
        )}
        <div className="glass flex items-center gap-2.5 rounded-2xl p-2.5">
          <Avatar src={avatar} name={name} size={32} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium">{name}</p>
            <p className="text-[11px] text-silver-dim">{ROLE_LABEL[role]}</p>
          </div>
          <form action={signOut}>
            <button className="rounded-lg p-1.5 text-silver-dim hover:bg-white/5 hover:text-paper" aria-label="Sign out" title="Sign out">
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
      </aside>

      {/* mobile */}
      <div className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#080304]/85 backdrop-blur-xl lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Link href="/admin" className="display text-[15px] font-bold tracking-[-0.02em]">
            AKTN <span className="text-crimson">STORE</span>
          </Link>
          <div className="flex items-center gap-2">
            <Avatar src={avatar} name={name} size={28} />
            <form action={signOut}>
              <button className="rounded-lg p-1.5 text-silver-dim" aria-label="Sign out">
                <LogOut className="size-4" />
              </button>
            </form>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2.5 [scrollbar-width:none]" aria-label="Dashboard">
          {items.map((i) => (
            <Link key={i.href} href={i.href} className={cn("shrink-0 rounded-full px-3 py-1.5 text-[12.5px] font-medium", isActive(i.href) ? "bg-white/[0.09] text-paper" : "text-silver-dim")}>
              {i.label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
