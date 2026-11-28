import { OrderForm } from "@/components/admin/order-form";
import { PageTitle } from "@/components/admin/ui";
import { can, requirePage } from "@/lib/auth";
import { listCatalogue, listCustomers } from "@/lib/data/admin";

export default async function NewOrderPage({ searchParams }: { searchParams: Promise<{ customer?: string }> }) {
  const admin = await requirePage("orders.manage");
  const [{ categories, products }, customers, sp] = await Promise.all([listCatalogue(), listCustomers(), searchParams]);
  return (
    <>
      <PageTitle title="New order" sub="Record a sale from a Discord ticket. Totals and discounts are calculated for you." back={{ href: "/admin/orders", label: "Orders" }} />
      <OrderForm
        customers={customers.map((c) => ({ id: c.id, roblox_username: c.roblox_username, completed_orders: c.completed_orders, total_spent: Number(c.total_spent) }))}
        categories={categories}
        products={products}
        canDelete={can(admin, "orders.delete")}
        presetCustomer={sp.customer}
      />
    </>
  );
}
