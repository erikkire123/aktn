import Link from "next/link";
import { notFound } from "next/navigation";
import { ActivityList } from "@/components/admin/activity-list";
import { CustomerActions, NotesEditor } from "@/components/admin/customer-profile";
import { Kpi, PageTitle, Panel, PAYMENT_LABEL, StatusBadge, Td, Th } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { Avatar, Badge, EmptyState } from "@/components/ui/primitives";
import { can, requirePage } from "@/lib/auth";
import { getCustomer, listLogs, listOrders } from "@/lib/data/admin";
import { compactYen, date, fmt, robux } from "@/lib/format";
import { rankProgress, RANK_STYLE } from "@/lib/ranks";
import { RoleBadges } from "@/components/site/role-badges";
import { viewerRoles } from "@/lib/viewer";

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requirePage("customers.view");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const customer = await getCustomer(id);
  if (!customer) notFound();
  const [orders, logs, roles] = await Promise.all([
    can(admin, "orders.view") ? listOrders({ customerId: id }) : null,
    can(admin, "logs.view") ? listLogs({ entityId: id, pageSize: 50 }) : null,
    customer.discord_id ? viewerRoles(customer.discord_id) : [],
  ]);
  const prog = rankProgress(customer.completed_orders, Number(customer.total_spent));

  return (
    <>
      <PageTitle
        back={{ href: "/admin/customers", label: "Customers" }}
        title={customer.roblox_username}
        sub={
          <span className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${RANK_STYLE[prog.current.id]}`}>{prog.current.name}</span>
            {customer.hide_from_leaderboard && <Badge tone="muted">Hidden from leaderboard</Badge>}
            <span>Added {date(customer.created_at)}</span>
          </span>
        }
        actions={
          <>
            {can(admin, "orders.manage") && (
              <Link href={`/admin/orders/new?customer=${customer.id}`} className={buttonClass("primary")}>
                New order
              </Link>
            )}
            <CustomerActions customer={customer} canManage={can(admin, "customers.manage")} canDelete={can(admin, "customers.delete")} />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Total spent" value={robux(customer.total_spent)} accent />
        <Kpi label="Successful orders" value={fmt(customer.completed_orders)} />
        <Kpi label="Yen purchased" value={compactYen(customer.total_yen)} />
        <Kpi label="Rank discount" value={`${prog.current.discount}%`} hint={prog.current.name} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Panel title="Rank progress">
            <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
              <div className="h-full rounded-full bg-gradient-to-r from-crimson-deep to-crimson" style={{ width: `${Math.round(prog.progress * 100)}%` }} />
            </div>
            <p className="mt-2.5 text-[13px] text-silver">{prog.next ? `${prog.hint} (${prog.next.discount}% discount)` : "VIP Customer — highest rank reached."}</p>
          </Panel>

          {orders && (
            <Panel title="Purchase history" bodyClass="!p-0">
              {orders.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-[13px]">
                    <thead className="border-b border-white/[0.05]">
                      <tr>
                        <Th>Order</Th>
                        <Th>Items</Th>
                        <Th>Payment</Th>
                        <Th>Status</Th>
                        <Th>Date</Th>
                        <Th className="text-right">Paid</Th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04]">
                      {orders.map((o) => (
                        <tr key={o.id} className="relative hover:bg-white/[0.025]">
                          <Td className="tabular font-medium">
                            <Link href={`/admin/orders/${o.id}`} className="after:absolute after:inset-0">
                              #{o.order_number}
                            </Link>
                          </Td>
                          <Td className="max-w-[220px] truncate text-silver">{o.items.map((i) => `${i.product_name} ×${i.quantity}`).join(", ")}</Td>
                          <Td className="text-silver">{PAYMENT_LABEL[o.payment_method]}</Td>
                          <Td>
                            <StatusBadge status={o.status} />
                          </Td>
                          <Td className="text-silver">{o.transaction_at ? date(o.transaction_at) : <span className="text-white/30">Unknown</span>}</Td>
                          <Td className="tabular text-right font-semibold">{robux(o.total)}</Td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState title="No orders yet" className="m-5" />
              )}
            </Panel>
          )}

          {logs && (
            <Panel title="Activity" bodyClass="!py-1">
              <ActivityList rows={logs.rows} />
            </Panel>
          )}
        </div>

        <div className="space-y-4">
          <Panel title="Profile">
            <div className="mb-4 flex items-center gap-3">
              <Avatar name={customer.roblox_username} size={44} />
              <div>
                <p className="font-semibold">{customer.roblox_username}</p>
                {customer.roblox_user_id && (
                  <a href={`https://www.roblox.com/users/${customer.roblox_user_id}/profile`} target="_blank" rel="noopener noreferrer" className="text-[12px] text-silver-dim hover:text-paper">
                    Roblox profile
                  </a>
                )}
              </div>
            </div>
            <dl className="space-y-2.5 text-[13px]">
              <Field k="Roblox user ID" v={customer.roblox_user_id} mono />
              <Field k="Discord username" v={customer.discord_username} />
              <Field k="Discord ID" v={customer.discord_id} mono />
              {roles.length > 0 && (
                <div>
                  <dt className="mb-1.5 text-silver-dim">Discord roles</dt>
                  <RoleBadges roles={roles} />
                </div>
              )}
              <Field k="First purchase" v={date(customer.first_purchase_at)} />
              <Field k="Most recent purchase" v={date(customer.last_purchase_at)} />
            </dl>
          </Panel>
          <Panel title="Private notes">
            <NotesEditor customer={customer} canManage={can(admin, "customers.manage")} />
          </Panel>
        </div>
      </div>
    </>
  );
}

function Field({ k, v, mono }: { k: string; v: string | number | null | undefined; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-silver-dim">{k}</dt>
      <dd className={mono ? "font-mono text-[12px]" : ""}>{v ?? "—"}</dd>
    </div>
  );
}
