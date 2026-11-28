import { AccessManager } from "@/components/admin/access-manager";
import { PageTitle } from "@/components/admin/ui";
import { requirePage } from "@/lib/auth";
import { listAdmins } from "@/lib/data/admin";

export default async function AccessPage() {
  await requirePage("access.manage");
  const admins = await listAdmins();
  const owners = (process.env.OWNER_DISCORD_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return (
    <>
      <PageTitle title="Staff access" sub="Who can sign in to this dashboard, and what they can do." />
      <AccessManager admins={admins} owners={owners} />
    </>
  );
}
