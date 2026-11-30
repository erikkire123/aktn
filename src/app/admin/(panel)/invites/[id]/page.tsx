import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InviterDetail } from "@/components/admin/inviter-detail";
import { Kpi, PageTitle } from "@/components/admin/ui";
import { Avatar } from "@/components/ui/primitives";
import { requirePage } from "@/lib/auth";
import { inviteRewardYen, listInvites, listRedemptions, memberLites } from "@/lib/data/invites";
import { compactYen, date, fmt, robux } from "@/lib/format";
import { createServiceClient } from "@/lib/supabase/admin";

export default async function InviterPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePage("invites.manage");
  const { id } = await params;
  if (!/^\d{15,21}$/.test(id)) notFound();
  const db = createServiceClient();

  const [invites, redemptions, members, rate, allInvites, customer] = await Promise.all([
    listInvites({ inviterId: id }),
    listRedemptions(id),
    memberLites(),
    inviteRewardYen(),
    db.from("invites").select("inviter_id, inviter_name, invited_id, invited_name").then((r) => (r.data ?? []) as { inviter_id: string; inviter_name: string; invited_id: string; invited_name: string }[]),
    db.from("customer_stats").select("id, roblox_username, total_spent, completed_orders").eq("discord_id", id).maybeSingle().then((r) => r.data),
  ]);

  const byId = new Map(members.map((m) => [m.id, m]));
  const m = byId.get(id);
  const ownInvite = allInvites.find((i) => i.invited_id === id);
  const nameOf = (uid: string) => byId.get(uid)?.name ?? allInvites.find((i) => i.invited_id === uid)?.invited_name ?? allInvites.find((i) => i.inviter_id === uid)?.inviter_name ?? uid;
  if (!m && !invites.length && !ownInvite) notFound();

  // Invite chain upwards: who invited them, who invited that person, …
  const chain: string[] = [];
  let cur = ownInvite?.inviter_id;
  while (cur && !chain.includes(cur) && chain.length < 10) {
    chain.unshift(cur);
    cur = allInvites.find((i) => i.invited_id === cur)?.inviter_id;
  }
  // How many people each of their invitees went on to invite
  const subCounts: Record<string, number> = {};
  for (const inv of invites) subCounts[inv.invited_id] = allInvites.filter((x) => x.inviter_id === inv.invited_id).length;

  const valid = invites.filter((i) => i.status === "valid");
  const owed = valid.filter((i) => !i.redemption_id).reduce((s, i) => s + i.reward_yen, 0);
  const earned = valid.reduce((s, i) => s + i.reward_yen, 0);

  return (
    <>
      <PageTitle back={{ href: "/admin/invites", label: "Invite rewards" }} title={m?.name ?? nameOf(id)} sub={m ? `@${m.username} · ${id}` : id} />

      <div className="glass mb-4 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl px-5 py-4 text-[13px]">
        <Avatar src={m?.avatar} name={m?.name ?? nameOf(id)} size={44} />
        <div>
          <p className="text-silver-dim">Invited by</p>
          {chain.length ? (
            <p className="flex flex-wrap items-center gap-1">
              {chain.map((c, i) => (
                <span key={c} className="flex items-center gap-1">
                  {i > 0 && <ChevronRight className="size-3.5 text-white/30" />}
                  <Link href={`/admin/invites/${c}`} className={i === chain.length - 1 ? "font-semibold text-paper hover:underline" : "text-silver hover:underline"}>
                    {nameOf(c)}
                  </Link>
                </span>
              ))}
            </p>
          ) : (
            <p className="text-silver">Not recorded</p>
          )}
        </div>
        {m?.joinedAt && (
          <div>
            <p className="text-silver-dim">Joined the server</p>
            <p className="font-medium">{date(m.joinedAt)}</p>
          </div>
        )}
        <div>
          <p className="text-silver-dim">Customer</p>
          {customer ? (
            <Link href={`/admin/customers/${customer.id}`} className="font-medium hover:underline">
              {customer.roblox_username} · {robux(customer.total_spent)} · {customer.completed_orders} orders
            </Link>
          ) : (
            <p className="text-silver">No orders</p>
          )}
        </div>
        {!m && <p className="text-[12px] text-amber-200/80">Not in the server anymore (or the member list isn&apos;t available).</p>}
      </div>

      <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Valid invites" value={fmt(valid.length)} hint={`${invites.length - valid.length} fake or left`} />
        <Kpi label="Earned" value={compactYen(earned)} />
        <Kpi label="Redeemed" value={compactYen(earned - owed)} />
        <Kpi label="Owed" value={compactYen(owed)} accent={owed > 0} />
      </div>

      <InviterDetail inviterId={id} invites={invites} redemptions={redemptions} members={members} rate={rate} subCounts={subCounts} />
    </>
  );
}
