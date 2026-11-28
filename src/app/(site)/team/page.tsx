import { DiscordCTA } from "@/components/site/discord-cta";
import { PageHeader } from "@/components/site/page-header";
import { StaffGrid } from "@/components/site/staff-grid";
import { getStaff } from "@/lib/data/public";

export const revalidate = 300;
export const metadata = { title: "Team" };

export default async function TeamPage() {
  const { data } = await getStaff();
  return (
    <>
      <PageHeader title="The team" sub="The people behind AKTN STORE. Only trust staff listed here — always check the Discord ID before paying anyone." />
      <StaffGrid staff={data} />
      <div className="mt-20">
        <DiscordCTA title="Talk to the team" body="Questions about an order? Open a ticket in the Discord and a staff member will reply." />
      </div>
    </>
  );
}
