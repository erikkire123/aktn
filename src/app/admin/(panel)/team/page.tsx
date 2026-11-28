import { TeamManager } from "@/components/admin/team-manager";
import { PageTitle } from "@/components/admin/ui";
import { requirePage } from "@/lib/auth";
import { listStaff } from "@/lib/data/admin";
import { discordIntegrationEnabled } from "@/lib/discord";

export default async function TeamAdminPage() {
  await requirePage("staff.manage");
  const staff = await listStaff();
  return (
    <>
      <PageTitle title="Team page" sub="Who appears on the public team page. The owner is shown separately at the top." />
      <TeamManager staff={staff} discordEnabled={discordIntegrationEnabled()} />
    </>
  );
}
