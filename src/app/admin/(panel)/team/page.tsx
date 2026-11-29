import { TeamManager } from "@/components/admin/team-manager";
import { PageTitle } from "@/components/admin/ui";
import { requirePage } from "@/lib/auth";
import { listStaff } from "@/lib/data/admin";
import { discordIntegrationEnabled, fetchDiscordUser } from "@/lib/discord";

export default async function TeamAdminPage() {
  await requirePage("staff.manage");
  const staff = await listStaff();
  const enabled = discordIntegrationEnabled();
  const entries = await Promise.all(
    staff.map(async (s) => {
      const d = s.discord_id && enabled ? await fetchDiscordUser(s.discord_id) : null;
      return [s.id, d ? { avatar: d.avatarUrl, username: d.username } : null] as const;
    }),
  );
  return (
    <>
      <PageTitle title="Team page" sub="Who appears on the public team page. The owner is shown separately at the top." />
      <TeamManager staff={staff} discordEnabled={enabled} profiles={Object.fromEntries(entries)} />
    </>
  );
}
