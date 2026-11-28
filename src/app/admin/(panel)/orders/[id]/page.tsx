import { notFound } from "next/navigation";
import { ActivityList } from "@/components/admin/activity-list";
import { OrderForm } from "@/components/admin/order-form";
import { PageTitle, Panel } from "@/components/admin/ui";
import { can, requirePage } from "@/lib/auth";
import { getOrder, listCatalogue, listCustomers, listLogs } from "@/lib/data/admin";
import { date } from "@/lib/format";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requirePage("orders.view");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const order = await getOrder(id);
  if (!order) notFound();
  const [{ categories, products }, customers, logs] = await Promise.all([listCatalogue(), listCustomers(), can(admin, "logs.view") ? listLogs({ entityId: id, pageSize: 100 }) : null]);
  const customer = customers.find((c) => c.id === order.customer_id);

  return (
    <>
      <PageTitle
        title={`Order #${order.order_number}`}
        sub={`${customer?.roblox_username ?? "Unknown customer"} · created ${date(order.created_at, true)}${order.completed_at ? ` · completed ${date(order.completed_at, true)}` : ""}`}
        back={{ href: "/admin/orders", label: "Orders" }}
      />
      {can(admin, "orders.manage") ? (
        <OrderForm
          key={order.updated_at}
          order={order}
          customers={customers.map((c) => ({ id: c.id, roblox_username: c.roblox_username, completed_orders: c.completed_orders, total_spent: Number(c.total_spent) }))}
          categories={categories}
          products={products}
          canDelete={can(admin, "orders.delete")}
        />
      ) : (
        <ReadOnlyOrder order={order} />
      )}
      {logs && (
        <Panel className="mt-4" title="Order history" bodyClass="!py-1">
          <ActivityList rows={logs.rows} />
        </Panel>
      )}
    </>
  );
}

function ReadOnlyOrder({ order }: { order: NonNullable<Awaited<ReturnType<typeof getOrder>>> }) {
  return (
    <Panel title="Items">
      <ul className="tabular space-y-1 text-[13px]">
        {order.items.map((i) => (
          <li key={i.id} className="flex justify-between">
            <span>
              {i.product_name} × {i.quantity}
            </span>
            <span>{i.line_total} R$</span>
          </li>
        ))}
        <li className="flex justify-between border-t border-white/10 pt-2 font-semibold">
          <span>Total</span>
          <span>{order.total} R$</span>
        </li>
      </ul>
    </Panel>
  );
}
