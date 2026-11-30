import { Receipt, Search } from "lucide-react";
import Link from "next/link";
import { PageTitle, PAYMENT_LABEL, StatusBadge, Td, Th } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/primitives";
import { can, requirePage } from "@/lib/auth";
import { listOrders } from "@/lib/data/admin";
import { date, fmt, robux } from "@/lib/format";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; payment?: string }> }) {
  const admin = await requirePage("orders.view");
  const sp = await searchParams;
  const status = sp.status ?? "all";
  const orders = await listOrders({ status, q: sp.q, payment: sp.payment });
  const tabs = ["all", "pending", "completed", "cancelled", "refunded"];
  const qs = (s: string) => {
    const p = new URLSearchParams();
    if (s !== "all") p.set("status", s);
    if (sp.q) p.set("q", sp.q);
    if (sp.payment) p.set("payment", sp.payment);
    return p.size ? `?${p}` : "";
  };

  return (
    <>
      <PageTitle
        title="Orders"
        sub="Only completed orders count towards revenue, ranks and the leaderboard."
        actions={
          can(admin, "orders.manage") && (
            <Link href="/admin/orders/new" className={buttonClass("primary")}>
              New order
            </Link>
          )
        }
      />
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <nav className="flex gap-1 overflow-x-auto [scrollbar-width:none]" aria-label="Filter by status">
          {tabs.map((t) => (
            <Link
              key={t}
              href={`/admin/orders${qs(t)}`}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium capitalize ${status === t ? "bg-white/[0.09] text-paper" : "text-silver-dim hover:text-paper"}`}
            >
              {t}
            </Link>
          ))}
        </nav>
        <form className="flex flex-wrap gap-2" action="/admin/orders">
          {status !== "all" && <input type="hidden" name="status" value={status} />}
          <div className="relative w-full sm:w-auto">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/30" />
            <input name="q" defaultValue={sp.q} placeholder="Order #, customer, product…" className="field pl-9 sm:!w-64" />
          </div>
          <select name="payment" defaultValue={sp.payment ?? "all"} className="field !w-auto" aria-label="Payment method">
            <option value="all">Any payment</option>
            <option value="gamepass">Gamepass</option>
            <option value="plus">Plus</option>
            <option value="other">Other</option>
          </select>
          <button className={buttonClass("secondary")}>Filter</button>
          <a href="/admin/export/orders" className={buttonClass("ghost")}>
            Export CSV
          </a>
        </form>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={<Receipt className="size-6" />}
          title={sp.q || status !== "all" ? "No orders match these filters" : "No orders yet"}
          body={sp.q || status !== "all" ? "Try another status or search." : "Record a sale after a ticket is paid and delivered."}
          action={
            can(admin, "orders.manage") && (
              <Link href="/admin/orders/new" className={buttonClass("primary", "sm")}>
                Create the first order
              </Link>
            )
          }
        />
      ) : (
        <div className="glass overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[760px] text-[13px]">
            <thead className="border-b border-white/[0.06]">
              <tr>
                <Th>Order</Th>
                <Th>Customer</Th>
                <Th>Items</Th>
                <Th>Payment</Th>
                <Th>Status</Th>
                <Th>Date</Th>
                <Th className="text-right">Total</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {orders.map((o) => (
                <tr key={o.id} className="group relative transition-colors hover:bg-white/[0.025]">
                  <Td className="tabular font-medium">
                    <Link href={`/admin/orders/${o.id}`} className="after:absolute after:inset-0">
                      #{o.order_number}
                    </Link>
                  </Td>
                  <Td>{o.customer?.roblox_username ?? "—"}</Td>
                  <Td className="max-w-[260px] truncate text-silver">{o.items.map((i) => `${i.product_name} ×${fmt(i.quantity)}`).join(", ")}</Td>
                  <Td className="text-silver">{PAYMENT_LABEL[o.payment_method]}</Td>
                  <Td>
                    <StatusBadge status={o.status} />
                  </Td>
                  <Td className="whitespace-nowrap text-silver">{o.transaction_at ? date(o.transaction_at) : <span className="text-white/30">Unknown</span>}</Td>
                  <Td className="tabular text-right font-semibold">
                    {robux(o.total)}
                    {o.discount_amount > 0 && <span className="block text-[11px] font-normal text-silver-dim">−{o.discount_percent}%</span>}
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t border-white/[0.05] px-4 py-2.5 text-[12px] text-silver-dim">
            {orders.length} order{orders.length === 1 ? "" : "s"}
          </p>
        </div>
      )}
    </>
  );
}
