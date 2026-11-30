import { MembersTable } from "@/components/admin/members-table";
import { Kpi, PageTitle, Panel } from "@/components/admin/ui";
import { requirePage } from "@/lib/auth";
import { memberDirectory } from "@/lib/data/members";
import { fmt } from "@/lib/format";

export default async function MembersPage() {
  await requirePage("invites.manage");
  const { rows, memberListOk } = await memberDirectory();
  const inServer = rows.filter((r) => r.inServer);
  return (
    <>
      <PageTitle title="Members" sub="Everyone in the Discord, who invited them, and what they've bought. Click anyone for their invite page." />
      {!memberListOk && (
        <Panel className="mb-4">
          <p className="text-[13px] text-amber-100">
            The Discord member list didn&apos;t load, so only people from the invite log are shown. Check <strong>Discord roles</strong> in the sidebar for the fix (Server Members Intent).
          </p>
        </Panel>
      )}
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="In the server" value={fmt(inServer.length)} />
        <Kpi label="Invite recorded" value={fmt(inServer.filter((r) => r.invitedById).length)} hint={inServer.length ? `${Math.round((inServer.filter((r) => r.invitedById).length / inServer.length) * 100)}% of members` : undefined} />
        <Kpi label="Customers" value={fmt(rows.filter((r) => r.customerId).length)} />
        <Kpi label="Left the server" value={fmt(rows.filter((r) => !r.inServer).length)} />
      </div>
      <MembersTable rows={rows} />
    </>
  );
}
