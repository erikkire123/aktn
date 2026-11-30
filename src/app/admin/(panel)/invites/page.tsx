import { InvitesBoard } from "@/components/admin/invites-board";
import { Kpi, PageTitle } from "@/components/admin/ui";
import { requirePage } from "@/lib/auth";
import { inviteRewardYen, listInvites, listInviterStats, listRedemptions, memberLites } from "@/lib/data/invites";
import { compactYen, fmt } from "@/lib/format";

export default async function InvitesPage() {
  await requirePage("invites.manage");
  const [inviters, invites, redemptions, members, rate] = await Promise.all([listInviterStats(), listInvites(), listRedemptions(), memberLites(), inviteRewardYen()]);
  const valid = invites.filter((i) => i.status === "valid").length;
  const earned = inviters.reduce((s, r) => s + r.earned_yen, 0);
  const redeemed = inviters.reduce((s, r) => s + r.redeemed_yen, 0);
  const owed = inviters.reduce((s, r) => s + r.owed_yen, 0);
  const owedPeople = inviters.filter((r) => r.owed_yen > 0).length;

  return (
    <>
      <PageTitle title="Invite rewards" sub="Who invited who, what they've earned, and what's been paid out." />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        <Kpi label="Valid invites" value={fmt(valid)} hint={`${fmt(invites.length - valid)} fake or left`} />
        <Kpi label="Inviters" value={fmt(inviters.length)} />
        <Kpi label="Yen earned" value={compactYen(earned)} />
        <Kpi label="Yen redeemed" value={compactYen(redeemed)} />
        <Kpi label="Yen owed" value={compactYen(owed)} hint={owedPeople ? `${owedPeople} people waiting` : "All paid out"} accent={owed > 0} />
      </div>
      <InvitesBoard inviters={inviters} invites={invites} redemptions={redemptions} members={members} rate={rate} />
    </>
  );
}
