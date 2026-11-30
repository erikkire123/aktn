import Link from "next/link";
import { ActivityList } from "@/components/admin/activity-list";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { Kpi, PageTitle, Panel } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { Avatar, EmptyState } from "@/components/ui/primitives";
import { can, requirePage } from "@/lib/auth";
import { listCustomers, listLogs, overview, revenueSeries } from "@/lib/data/admin";
import { listInviterStats } from "@/lib/data/invites";
import { compactYen as cy } from "@/lib/format";
import { compactYen, fmt, robux } from "@/lib/format";
import { rankFor, RANK_STYLE } from "@/lib/ranks";

export default async function Overview({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const admin = await requirePage();
  const { denied } = await searchParams;
  const canOrders = can(admin, "orders.view");
  const canCustomers = can(admin, "customers.view");
  const canLogs = can(admin, "logs.view");
  const canInvites = can(admin, "invites.manage");

  const [stats, series, customers, logs] = await Promise.all([
    canOrders ? overview() : null,
    canOrders ? revenueSeries("30d") : [],
    canCustomers ? listCustomers() : [],
    canLogs ? listLogs({ pageSize: 8 }) : null,
  ]);
  const inviters = canInvites ? await listInviterStats().catch(() => []) : [];
  const owedInviters = inviters.filter((r) => r.owed_yen > 0).sort((a, b) => b.owed_yen - a.owed_yen);
  const top = customers.filter((c) => c.completed_orders > 0).slice(0, 5);
  const hour = new Date().getUTCHours();

  return (
    <>
      <PageTitle
        title={`Good ${hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening"}, ${admin.name}`}
        sub="Here's how the store is doing."
        actions={
          can(admin, "orders.manage") && (
            <Link href="/admin/orders/new" className={buttonClass("primary", "md")}>
              New order
            </Link>
          )
        }
      />
      {denied && <p className="mb-5 rounded-xl border border-red-400/20 bg-red-500/[0.07] px-4 py-3 text-[13px] text-red-100">You don&apos;t have permission to open that page.</p>}

      {stats && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Kpi label="Revenue" value={robux(stats.revenue)} hint="Completed orders, after discounts" accent />
          <Kpi label="Yen sold" value={compactYen(stats.yen)} />
          <Kpi label="Completed orders" value={fmt(stats.completedOrders)} />
          <Kpi label="Customers" value={fmt(stats.customers)} />
          <Link href="/admin/orders?status=pending" className="contents">
            <Kpi label="Pending orders" value={fmt(stats.pendingOrders)} hint={stats.pendingOrders ? "Needs attention" : "All clear"} />
          </Link>
        </div>
      )}

      {canOrders && (
        <div className="mt-4">
          <RevenueChart initial={series} />
        </div>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {stats && (
          <Panel title="Most popular products" bodyClass="!p-0">
            {stats.popular.length ? (
              <table className="tabular w-full text-[13px]">
                <thead className="text-left text-[12px] text-silver-dim">
                  <tr>
                    <th className="px-5 py-2 font-medium">Product</th>
                    <th className="px-5 py-2 text-right font-medium">Orders</th>
                    <th className="px-5 py-2 text-right font-medium">Qty</th>
                    <th className="px-5 py-2 text-right font-medium">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {stats.popular.map((p) => (
                    <tr key={p.name}>
                      <td className="px-5 py-2.5">{p.name}</td>
                      <td className="px-5 py-2.5 text-right text-silver">{fmt(p.orders)}</td>
                      <td className="px-5 py-2.5 text-right text-silver">{fmt(p.quantity)}</td>
                      <td className="px-5 py-2.5 text-right">{robux(p.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <EmptyState title="No completed orders yet" className="m-5 border-none" />
            )}
          </Panel>
        )}
        {canCustomers && (
          <Panel title="Highest spending customers" action={<Link href="/admin/customers" className="text-[12px] text-silver-dim hover:text-paper">All customers</Link>} bodyClass="!py-2">
            {top.length ? (
              <ul className="divide-y divide-white/[0.04]">
                {top.map((c, i) => {
                  const rank = rankFor(c.completed_orders, c.total_spent);
                  return (
                    <li key={c.id}>
                      <Link href={`/admin/customers/${c.id}`} className="flex items-center gap-3 py-2.5 hover:opacity-80">
                        <span className="tabular w-4 text-[12px] text-silver-dim">{i + 1}</span>
                        <Avatar name={c.roblox_username} size={28} />
                        <span className="flex-1 truncate text-[13px] font-medium">{c.roblox_username}</span>
                        <span className={`hidden rounded-full border px-2 py-0.5 text-[11px] sm:inline ${RANK_STYLE[rank.id]}`}>{rank.name}</span>
                        <span className="tabular w-24 text-right text-[13px] font-semibold">{robux(c.total_spent)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState title="No spending yet" className="border-none py-8" />
            )}
          </Panel>
        )}
      </div>

      {canInvites && (
        <Panel className="mt-4" title="Invite rewards" action={<Link href="/admin/invites" className="text-[12px] text-silver-dim hover:text-paper">Open tracker</Link>} bodyClass="!py-3">
          <div className="flex flex-wrap gap-x-8 gap-y-2 text-[13px]">
            <span>
              <span className="text-silver-dim">Valid invites </span>
              <span className="tabular font-semibold">{inviters.reduce((s, r) => s + r.valid_invites, 0)}</span>
            </span>
            <span>
              <span className="text-silver-dim">Yen owed </span>
              <span className="tabular font-semibold text-amber-200">{cy(inviters.reduce((s, r) => s + r.owed_yen, 0))}</span>
            </span>
            <span>
              <span className="text-silver-dim">Yen paid out </span>
              <span className="tabular font-semibold">{cy(inviters.reduce((s, r) => s + r.redeemed_yen, 0))}</span>
            </span>
          </div>
          {owedInviters.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {owedInviters.slice(0, 8).map((r) => (
                <li key={r.inviter_id}>
                  <Link href={`/admin/invites/${r.inviter_id}`} className="tabular inline-flex items-center gap-1.5 rounded-full border border-amber-300/20 bg-amber-300/[0.06] px-3 py-1 text-[12.5px] text-amber-100 hover:border-amber-300/40">
                    {r.inviter_name || r.inviter_id} · {cy(r.owed_yen)}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}

      {logs && (
        <Panel className="mt-4" title="Recent activity" action={<Link href="/admin/activity" className="text-[12px] text-silver-dim hover:text-paper">Full log</Link>} bodyClass="!py-1">
          <ActivityList rows={logs.rows} compact />
        </Panel>
      )}
    </>
  );
}
