import { Trophy } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/site/page-header";
import { RoleBadges } from "@/components/site/role-badges";
import { Avatar, EmptyState } from "@/components/ui/primitives";
import { getPublicProfile } from "@/lib/data/profiles";
import { compactYen, date, fmt, robux } from "@/lib/format";
import { RANK_STYLE } from "@/lib/ranks";

export const revalidate = 30;

export default async function PublicProfilePage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const p = await getPublicProfile(handle);
  if (!p) notFound();

  return (
    <>
      <PageHeader title="Profile" />
      <section className="glass relative overflow-hidden rounded-3xl">
        <div aria-hidden className="absolute inset-x-0 top-0 h-32 bg-[radial-gradient(70%_140%_at_15%_0%,rgb(229_22_43/0.3),transparent_70%)]" />
        <div className="relative flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
          <Avatar src={p.avatar} name={p.displayName} size={88} className="ring-2 ring-white/15 ring-offset-4 ring-offset-[#0c0405]" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="display truncate text-[28px] font-semibold leading-tight">{p.displayName}</h2>
              {p.rank && p.rank.discount > 0 && !p.roles.some((r) => r.name.toLowerCase() === p.rank!.name.toLowerCase()) && <span className={`rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${RANK_STYLE[p.rank.id]}`}>{p.rank.name}</span>}
            </div>
            <p className="text-[14px] text-silver-dim">
              {[p.discordUsername && `@${p.discordUsername}`, p.robloxUsername && `Roblox: ${p.robloxUsername}`].filter(Boolean).join(" · ")}
            </p>
            <RoleBadges roles={p.roles} className="mt-3" />
          </div>
          {p.position && (
            <Link href="/leaderboard" className="flex items-center gap-2 self-start rounded-2xl border border-white/10 px-4 py-3 transition hover:border-white/20 sm:self-center">
              <Trophy className={p.position <= 3 ? "size-5 text-crimson-bright" : "size-5 text-silver-dim"} />
              <span>
                <span className="tabular display block text-[22px] font-semibold leading-none">#{p.position}</span>
                <span className="text-[11.5px] text-silver-dim">Top spenders</span>
              </span>
            </Link>
          )}
        </div>
      </section>

      {p.isCustomer ? (
        <>
          <section className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.06]">
            {[
              { k: "Spent", v: robux(p.totalSpent) },
              { k: "Orders", v: fmt(p.completedOrders) },
              { k: "Yen bought", v: compactYen(p.totalYen) },
            ].map((x) => (
              <div key={x.k} className="flex flex-col justify-center bg-[#0b0506]/95 p-4 text-center">
                <p className="tabular display whitespace-nowrap text-[18px] font-semibold leading-none sm:text-[22px]">{x.v}</p>
                <p className="mt-2 text-[12px] text-silver-dim">{x.k}</p>
              </div>
            ))}
          </section>

          <section className="mt-10">
            <div className="mb-4 flex items-end justify-between">
              <h2 className="display text-[24px] font-semibold">Orders</h2>
              {p.firstPurchase && <p className="text-[12.5px] text-silver-dim">Customer since {date(p.firstPurchase)}</p>}
            </div>
            {p.orders.length === 0 ? (
              <EmptyState title="No completed orders yet" />
            ) : (
              <ul className="glass divide-y divide-white/[0.05] rounded-2xl">
                {p.orders.map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5">
                    <span className="tabular w-14 text-[13px] font-semibold text-silver">#{o.order_number}</span>
                    <span className="min-w-0 flex-1 text-[13.5px]">{o.items.map((i) => (i.quantity > 1 ? `${i.product_name} × ${i.quantity}` : i.product_name)).join(", ")}</span>
                    {o.transaction_at && <span className="text-[12.5px] text-silver-dim">{date(o.transaction_at)}</span>}
                    <span className="tabular w-24 text-right text-[14px] font-semibold">{robux(o.total)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : (
        <EmptyState
          className="mt-3"
          title="No orders yet"
          body={p.rank ? `Member of the AKTN Discord with ${p.rank.discount}% off every order.` : "Member of the AKTN Discord. Orders show up here after their first purchase."}
        />
      )}
    </>
  );
}
