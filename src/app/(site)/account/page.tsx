import { LogOut, Receipt, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { signOutCustomer } from "@/app/account-actions";
import { LoginButton } from "@/components/site/login-button";
import { PageHeader } from "@/components/site/page-header";
import { RoleBadges } from "@/components/site/role-badges";
import { buttonClass } from "@/components/ui/button";
import { Avatar, EmptyState } from "@/components/ui/primitives";
import { DISCORD } from "@/lib/config";
import { compactYen, date, fmt, robux } from "@/lib/format";
import { rankProgress, RANK_STYLE } from "@/lib/ranks";
import { createServiceClient } from "@/lib/supabase/admin";
import type { Order, OrderItem, OrderStatus } from "@/lib/types";
import { filterShownRoles, getViewer } from "@/lib/viewer";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

const STATUS: Record<OrderStatus, { label: string; cls: string }> = {
  pending: { label: "Pending", cls: "text-amber-200 border-amber-300/20 bg-amber-300/[0.07]" },
  completed: { label: "Completed", cls: "text-emerald-200 border-emerald-400/20 bg-emerald-400/[0.08]" },
  cancelled: { label: "Cancelled", cls: "text-white/40 border-white/[0.06]" },
  refunded: { label: "Refunded", cls: "text-sky-200 border-sky-300/20 bg-sky-300/[0.07]" },
};

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const viewer = await getViewer(true);
  const { error } = await searchParams;

  if (!viewer) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center text-center">
        <h1 className="display text-silver-gradient text-[44px] font-semibold leading-tight">Your profile</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-silver">Log in with Discord to see your rank, discount, server roles and every order you&apos;ve placed with AKTN Store.</p>
        {error && <p className="mt-4 text-[13px] text-red-300">Login didn&apos;t complete. Please try again.</p>}
        <LoginButton className="mt-8" />
        <p className="mt-4 flex items-center gap-1.5 text-[12px] text-silver-dim">
          <ShieldCheck className="size-3.5" /> We only read your Discord name, avatar and ID.
        </p>
      </div>
    );
  }

  const c = viewer.customer;
  const [roles, orders] = await Promise.all([
    filterShownRoles(viewer.allRoles),
    c
      ? createServiceClient()
          .from("orders")
          .select("*, items:order_items(*)")
          .eq("customer_id", c.id)
          .neq("status", "cancelled")
          .order("transaction_at", { ascending: false })
          .then((r) => (r.data ?? []) as (Order & { items: OrderItem[] })[])
      : Promise.resolve([]),
  ]);
  const prog = c ? rankProgress(c.completed_orders, Number(c.total_spent)) : null;
  const rank = viewer.rank;
  const fromDiscord = viewer.rankSource === "discord";
  const publicHandle = c?.hide_from_leaderboard ? null : (viewer.username ?? c?.roblox_username ?? null);

  return (
    <>
      <PageHeader title="Your profile" />

      <section className="glass relative overflow-hidden rounded-3xl">
        <div aria-hidden className="absolute inset-x-0 top-0 h-32 bg-[radial-gradient(70%_140%_at_15%_0%,rgb(229_22_43/0.3),transparent_70%)]" />
        <div className="relative flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
          <Avatar src={viewer.avatarUrl} name={viewer.name} size={88} className="ring-2 ring-white/15 ring-offset-4 ring-offset-[#0c0405]" />
          <div className="min-w-0 flex-1">
            <h2 className="display truncate text-[28px] font-semibold leading-tight">{viewer.name}</h2>
            <p className="text-[14px] text-silver-dim">
              {viewer.username && `@${viewer.username}`}
              {c && <span className="ml-2">· Roblox: {c.roblox_username}</span>}
            </p>
            <RoleBadges roles={roles} className="mt-3" />
          </div>
          <div className="flex gap-2 sm:flex-col">
            {publicHandle && (
              <Link href={`/u/${encodeURIComponent(publicHandle)}`} className={buttonClass("secondary", "sm")}>
                Public profile
              </Link>
            )}
            {viewer.isAdmin && (
              <Link href="/admin" className={buttonClass("secondary", "sm")}>
                Open panel
              </Link>
            )}
            <form action={signOutCustomer}>
              <button className={buttonClass("ghost", "sm")}>
                <LogOut className="size-4" /> Log out
              </button>
            </form>
          </div>
        </div>
      </section>

      {rank && rank.discount > 0 && (
        <section className="glass mt-4 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] text-silver-dim">Your discount</p>
            <span className={`rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${RANK_STYLE[rank.id]}`}>{rank.name}</span>
          </div>
          <p className="tabular display mt-3 text-[40px] font-semibold leading-none">
            {rank.discount}% <span className="font-sans text-[15px] font-medium tracking-normal text-silver-dim">off every order — stacks with Plus</span>
          </p>
          {fromDiscord ? (
            <p className="mt-3 text-[13px] text-silver">From your {rank.name} role in the Discord server.</p>
          ) : (
            prog && (
              <>
                <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/[0.06]">
                  <div className="h-full rounded-full bg-gradient-to-r from-crimson-deep to-crimson" style={{ width: `${Math.round(prog.progress * 100)}%` }} />
                </div>
                <p className="mt-2 text-[13px] text-silver">{prog.next ? `${prog.hint} (${prog.next.discount}% off)` : "You've reached the top rank. Thank you!"}</p>
              </>
            )
          )}
        </section>
      )}

      {!c ? (
        <EmptyState
          className="mt-4"
          icon={<Receipt className="size-6" />}
          title="No orders linked yet"
          body="Your orders show up here once staff record your first purchase. Make sure they have your Discord account in your ticket."
          action={
            <a href={DISCORD.primary} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "sm")}>
              Open a ticket
            </a>
          }
        />
      ) : (
        <>
          <section className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.06]">
            {[
              { k: "Spent", v: robux(c.total_spent) },
              { k: "Orders", v: fmt(c.completed_orders) },
              { k: "Yen", v: compactYen(c.total_yen) },
            ].map((x) => (
              <div key={x.k} className="flex flex-col justify-center bg-[#0b0506]/95 p-4 text-center">
                <p className="tabular display whitespace-nowrap text-[18px] font-semibold leading-none sm:text-[22px]">{x.v}</p>
                <p className="mt-2 text-[12px] text-silver-dim">{x.k}</p>
              </div>
            ))}
          </section>

          <section className="mt-10">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <h2 className="display text-[24px] font-semibold">Your orders</h2>
            </div>
            {orders.length === 0 ? (
              <EmptyState title="No orders yet" />
            ) : (
              <OrderList orders={orders} />
            )}
          </section>
        </>
      )}
    </>
  );
}

function OrderList({ orders }: { orders: (Order & { items: OrderItem[] })[] }) {
  return (
    <ul className="space-y-2.5">
      {orders.map((o) => (
        <li key={o.id} className="glass rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-[14px] font-semibold">
                <span className="tabular">#{o.order_number}</span>
                <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${STATUS[o.status].cls}`}>{STATUS[o.status].label}</span>
              </p>
              <p className="mt-0.5 text-[12.5px] text-silver-dim">
                {o.transaction_at ? `${date(o.transaction_at)} · ` : ""}{o.payment_method === "plus" ? "Plus" : o.payment_method === "gamepass" ? "Gamepass" : "Other"}
              </p>
            </div>
            <div className="text-right">
              <p className="tabular text-[17px] font-semibold">{robux(o.total)}</p>
              {o.discount_amount > 0 && <p className="tabular text-[11.5px] text-silver-dim">saved {robux(o.discount_amount)}</p>}
            </div>
          </div>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {o.items.map((i) => (
              <li key={i.id} className="tabular rounded-lg border border-white/[0.06] bg-white/[0.025] px-2 py-1 text-[12px] text-silver">
                {i.product_name}
                {i.quantity > 1 && <span className="text-silver-dim"> × {i.quantity}</span>}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
