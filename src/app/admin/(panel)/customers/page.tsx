import { CustomersTable } from "@/components/admin/customers-table";
import { PageTitle } from "@/components/admin/ui";
import { can, requirePage } from "@/lib/auth";
import { listCustomers } from "@/lib/data/admin";

export default async function CustomersPage() {
  const admin = await requirePage("customers.view");
  const customers = await listCustomers();
  return (
    <>
      <PageTitle title="Customers" sub="Ranks and totals are calculated live from completed orders." />
      <CustomersTable customers={customers} canManage={can(admin, "customers.manage")} />
    </>
  );
}
