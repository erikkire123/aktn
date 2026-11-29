import { CalendarDays, Crown, EyeOff, LayoutDashboard, LogOut, ShieldCheck, ShoppingBag, Store, Trophy, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { signOutCustomer } from "@/app/account-actions";
import { ProfileBadges } from "@/components/site/profile-badges";
import { RoleBadges } from "@/components/site/role-badges";
import { ShareButton } from "@/components/site/share-button";
import { buttonClass } from "@/components/ui/button";
import { Avatar } from "@/components/ui/primitives";
import { DISCORD } from "@/lib/config";
import { getPublicProfile, ownerPendingOrders, type PublicOrder } from "@/lib/data/profiles";
import { compactYen, date, fmt, robux } from "@/lib/format";
import { rankProgress, RANK_STYLE } from "@/lib/ranks";
import { getViewer } from "@/lib/viewer";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const { handle } = await params;
  return { title: { absolute: `${decodeURIComponent(handle).replace(/^@/, "")} · AKTN Store` } };
}

export default async function ProfilePage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const viewerP = getViewer(); // starts now, in parallel with the profile lookup
  const p = await getPublicProfile(handle, viewerP);
  if (!p) notFound();
  const viewer = await viewerP;

  const isOwner = !!viewer && !!p.ownerDiscordId && viewer.discordId === p.ownerDiscordId;
  const pending = isOwner && p.customerId ? await ownerPendingOrders(p.customerId) : [];
  const prog = isOwner && p.isCustomer ? rankProgress(p.completedOrders, p.totalSpent) : null;
  const accent = p.accent ?? "#e5162b";
  const shareHandle = p.discordUsername ?? p.robloxUsername ?? p.handle;
  const hasRoleForRank = p.rank && p.roles.some((r) => r.name.toLowerCase() === p.rank!.name.toLowerCase());

  return (
    <div className="pt-4">
      {isOwner && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.025] px-4 py-2.5">
          <p className="flex items-center gap-2 text-[13px] text-silver">
            {p.hidden ? (
              <>
                <EyeOff className="size-4 text-silver-dim" /> Your profile is hidden — only you can see it.
              </>
            ) : (
              "This is your profile — this is what everyone sees."
            )}
          </p>
          <div className="flex gap-1.5">
            {viewer!.isAdmin && (
              <Link href="/admin" className={buttonClass("ghost", "sm")}>
                <LayoutDashboard className="size-4" /> Panel
              </Link>
            )}
            <form action={signOutCustomer}>
              <button className={buttonClass("ghost", "sm")}>
                <LogOut className="size-4" /> Log out
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Header */}
      <section className="glass relative overflow-hidden rounded-[28px]">
        <div aria-hidden className="absolute inset-x-0 top-0 h-40" style={{ background: `radial-gradient(70% 140% at 18% 0%, ${accent}55, transparent 70%)` }} />
        <div aria-hidden className="absolute inset-x-0 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${accent}aa, transparent)` }} />
        <div className="relative p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <Avatar src={p.avatar} name={p.displayName} size={104} className="ring-2 ring-offset-4 ring-offset-[#0c0405]" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="display truncate text-[30px] font-semibold leading-tight sm:text-[36px]">{p.displayName}</h1>
                {p.staff && (
                  <span
                    className={
                      p.staff.isOwner
                        ? "inline-flex items-center gap-1 rounded-full bg-crimson px-2.5 py-0.5 text-[12px] font-semibold text-white shadow-[0_6px_24px_-6px_rgb(229_22_43/0.7)]"
                        : "inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.07] px-2.5 py-0.5 text-[12px] font-semibold text-paper"
                    }
                  >
                    {p.staff.isOwner ? <Crown className="size-3.5" /> : <ShieldCheck className="size-3.5" />}
                    {p.staff.isOwner ? "Owner" : p.staff.position}
                  </span>
                )}
                {p.rank && !hasRoleForRank && <span className={`rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${RANK_STYLE[p.rank.id]}`}>{p.rank.name}</span>}
              </div>
              <p className="mt-0.5 text-[14px] text-silver-dim">{[p.discordUsername && `@${p.discordUsername}`, p.robloxUsername && `Roblox: ${p.robloxUsername}`].filter(Boolean).join(" · ")}</p>
              <RoleBadges roles={p.roles} className="mt-3" />
            </div>
            <div className="flex items-center gap-2 sm:flex-col sm:items-end">
              {p.position && (
                <Link href="/leaderboard" className="flex items-center gap-2 rounded-2xl border border-white/10 bg-black/20 px-4 py-2.5 transition hover:border-white/20">
                  <Trophy className={p.position <= 3 ? "size-5 text-amber-300" : "size-5 text-silver-dim"} />
                  <span>
                    <span className="tabular display block text-[20px] font-semibold leading-none">#{p.position}</span>
                    <span className="text-[11px] text-silver-dim">Top spenders</span>
                  </span>
                </Link>
              )}
              <ShareButton path={`/u/${encodeURIComponent(shareHandle)}`} />
            </div>
          </div>
          {(p.joinedServer || p.discordSince || p.lastPurchase) && (
            <dl className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[13px]">
              {p.joinedServer && <Info icon={<UserRound className="size-3.5" />} k="Joined the server" v={date(p.joinedServer)} />}
              {p.lastPurchase && <Info icon={<ShoppingBag className="size-3.5" />} k="Last purchase" v={date(p.lastPurchase)} />}
              {p.discordSince && <Info icon={<CalendarDays className="size-3.5" />} k="On Discord since" v={new Date(p.discordSince).toLocaleDateString("en-GB", { month: "short", year: "numeric" })} />}
            </dl>
          )}
          <ProfileBadges badges={p.badges} className="mt-5" />
        </div>
      </section>

      {p.isCustomer ? (
        <>
          <section className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.06] sm:grid-cols-4">
            {[
              { k: "Spent", v: robux(p.totalSpent) },
              { k: "Orders", v: fmt(p.completedOrders) },
              { k: "Yen bought", v: compactYen(p.totalYen) },
              { k: "Discount", v: p.rank ? `${p.rank.discount}%` : "—" },
            ].map((x) => (
              <div key={x.k} className="flex flex-col justify-center bg-[#0b0506]/95 p-4 text-center">
                <p className="tabular display whitespace-nowrap text-[20px] font-semibold leading-none sm:text-[24px]">{x.v}</p>
                <p className="mt-2 text-[12px] text-silver-dim">{x.k}</p>
              </div>
            ))}
          </section>

          {prog && (
            <section className="glass mt-3 rounded-2xl p-5">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-silver-dim">Your progress</span>
                <span className="text-silver">{prog.next ? `Next: ${prog.next.name} (${prog.next.discount}% off)` : "Top rank reached"}</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-gradient-to-r from-crimson-deep to-crimson" style={{ width: `${Math.round(prog.progress * 100)}%` }} />
              </div>
              <p className="mt-2 text-[12.5px] text-silver-dim">{prog.next ? prog.hint : "Thank you for supporting AKTN Store!"} · Only you can see this.</p>
            </section>
          )}

          {pending.length > 0 && (
            <section className="mt-8">
              <h2 className="display mb-3 text-[20px] font-semibold">
                In progress <span className="ml-1 font-sans text-[13px] font-normal tracking-normal text-silver-dim">only you can see these</span>
              </h2>
              <OrderList orders={pending} pending />
            </section>
          )}

          <section className="mt-10">
            <div className="mb-4 flex items-end justify-between">
              <h2 className="display text-[24px] font-semibold">Orders</h2>
              {p.firstPurchase && <p className="text-[12.5px] text-silver-dim">Customer since {date(p.firstPurchase)}</p>}
            </div>
            {p.orders.length === 0 ? <p className="glass rounded-2xl px-5 py-8 text-center text-[14px] text-silver-dim">No completed orders yet.</p> : <OrderList orders={p.orders} />}
          </section>
        </>
      ) : (
        <section className="glass mt-3 flex flex-col items-center rounded-2xl px-6 py-10 text-center">
          <p className="text-[15px] font-medium">{isOwner ? "You haven't ordered yet" : "No orders yet"}</p>
          <p className="mt-1.5 max-w-sm text-[13.5px] text-silver-dim">
            {p.rank ? `${isOwner ? "You get" : "They get"} ${p.rank.discount}% off every order from the ${p.rank.name} role.` : p.isMember ? "A member of the AKTN Discord." : "Orders appear here after the first purchase."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link href="/marketplace" className={buttonClass("primary", "sm")}>
              <Store className="size-4" /> Browse the shop
            </Link>
            {!p.isMember && isOwner && (
              <a href={DISCORD.primary} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
                Join the Discord
              </a>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

function OrderList({ orders, pending }: { orders: PublicOrder[]; pending?: boolean }) {
  return (
    <ul className="space-y-2">
      {orders.map((o) => (
        <li key={o.id} className="glass flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl px-5 py-3.5">
          <span className="tabular w-14 text-[13px] font-semibold text-silver">#{o.order_number}</span>
          <ul className="flex min-w-0 flex-1 flex-wrap gap-1.5">
            {o.items.map((i, idx) => (
              <li key={idx} className="rounded-lg border border-white/[0.06] bg-white/[0.025] px-2 py-0.5 text-[12.5px]">
                {i.product_name}
                {i.quantity > 1 && <span className="text-silver-dim"> × {i.quantity}</span>}
              </li>
            ))}
          </ul>
          {pending ? (
            <span className="rounded-full border border-amber-300/20 bg-amber-300/[0.07] px-2 py-0.5 text-[11px] font-medium text-amber-200">Pending</span>
          ) : (
            o.transaction_at && <span className="text-[12.5px] text-silver-dim">{date(o.transaction_at)}</span>
          )}
          <span className="tabular w-24 text-right text-[14px] font-semibold">{robux(o.total)}</span>
        </li>
      ))}
    </ul>
  );
}

function Info({ icon, k, v }: { icon: React.ReactNode; k: string; v: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-silver-dim">{icon}</span>
      <dt className="text-silver-dim">{k}</dt>
      <dd className="font-medium text-paper">{v}</dd>
    </div>
  );
}
