"use client";
import { CheckCheck, Plus } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { redeemInvites } from "@/app/admin/_actions/invites";
import type { MemberLite } from "@/lib/data/invites";
import { cn, date, fmt } from "@/lib/format";
import type { Invite, InviteRedemption } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { Button } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { Avatar, Badge, EmptyState, Label } from "../ui/primitives";
import { AddInviteDialog, InviteLog, RedemptionsTable } from "./invites-board";

const yen = (n: number) => `${fmt(n)} ¥`;

export function InviterDetail({
  inviterId,
  invites,
  redemptions,
  members,
  rate,
  subCounts,
}: {
  inviterId: string;
  invites: Invite[];
  redemptions: InviteRedemption[];
  members: MemberLite[];
  rate: number;
  subCounts: Record<string, number>;
}) {
  const owed = invites.filter((i) => i.status === "valid" && !i.redemption_id);
  const [picked, setPicked] = useState<string[]>([]);
  const [confirm, setConfirm] = useState(false);
  const [notes, setNotes] = useState("");
  const [adding, setAdding] = useState(false);
  const { run, pending } = useAction();
  const avatars = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);
  const selection = picked.length ? owed.filter((i) => picked.includes(i.id)) : owed;
  const total = selection.reduce((s, i) => s + i.reward_yen, 0);

  return (
    <div className="space-y-8">
      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold">Owed invites</h2>
            <p className="text-[13px] text-silver-dim">{owed.length ? "Tick the ones being paid now, or redeem them all." : "Nothing owed right now."}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setAdding(true)}>
              <Plus className="size-4" /> Add invite
            </Button>
            <Button disabled={!owed.length} onClick={() => setConfirm(true)}>
              <CheckCheck className="size-4" /> {picked.length ? `Redeem ${picked.length} selected` : `Redeem all (${owed.length})`} · {yen(total)}
            </Button>
          </div>
        </div>
        {owed.length > 0 && (
          <ul className="glass divide-y divide-white/[0.05] rounded-2xl">
            <li className="flex items-center gap-3 px-4 py-2 text-[12px] text-silver-dim">
              <input type="checkbox" className="accent-[#e5162b]" aria-label="Select all" checked={picked.length === owed.length} onChange={(e) => setPicked(e.target.checked ? owed.map((i) => i.id) : [])} />
              Select all
            </li>
            {owed.map((i) => {
              const m = avatars.get(i.invited_id);
              const on = picked.includes(i.id);
              return (
                <li key={i.id}>
                  <label className={cn("flex cursor-pointer items-center gap-3 px-4 py-2.5", on && "bg-crimson/[0.06]")}>
                    <input type="checkbox" className="accent-[#e5162b]" checked={on} onChange={() => setPicked((p) => (on ? p.filter((x) => x !== i.id) : [...p, i.id]))} />
                    <Avatar src={m?.avatar} name={m?.name ?? (i.invited_name || "?")} size={28} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium">{m?.name ?? (i.invited_name || i.invited_id)}</span>
                      <span className="block truncate text-[11.5px] text-silver-dim">{i.joined_at ? `joined ${date(i.joined_at)}` : `added ${date(i.created_at)}`}</span>
                    </span>
                    <span className="tabular text-[13px] font-semibold text-amber-200">{yen(i.reward_yen)}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-[16px] font-semibold">Everyone they invited</h2>
        {invites.length ? <InviteLog rows={invites} avatars={avatars} compact /> : <EmptyState title="No invites yet" />}
        {Object.values(subCounts).some((n) => n > 0) && (
          <p className="mt-2 text-[12px] text-silver-dim">
            Their invitees brought in{" "}
            <span className="text-paper">{Object.values(subCounts).reduce((s, n) => s + n, 0)}</span> more members.{" "}
            {Object.entries(subCounts)
              .filter(([, n]) => n > 0)
              .slice(0, 6)
              .map(([id, n]) => (
                <Link key={id} href={`/admin/invites/${id}`} className="mr-2 inline-flex items-center gap-1 hover:text-paper">
                  {avatars.get(id)?.name ?? invites.find((x) => x.invited_id === id)?.invited_name ?? id} <Badge tone="neutral">{n}</Badge>
                </Link>
              ))}
          </p>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-[16px] font-semibold">Redemption history</h2>
        <RedemptionsTable rows={redemptions} compact />
      </section>

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        size="sm"
        title={`Mark ${selection.length} invite${selection.length === 1 ? "" : "s"} as redeemed?`}
        description={`${yen(total)} — use this once you've paid them in-game.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button
              loading={pending}
              onClick={async () => {
                const r = await run(() => redeemInvites(inviterId, selection.map((i) => i.id), notes));
                if (r.ok) {
                  setConfirm(false);
                  setPicked([]);
                  setNotes("");
                }
              }}
            >
              Mark redeemed
            </Button>
          </>
        }
      >
        <Label hint="optional">Notes</Label>
        <input className="field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. paid 150k Yen in game" />
        <p className="mt-2 text-[12px] text-silver-dim">You can undo this from the redemption history.</p>
      </Dialog>
      <AddInviteDialog open={adding} onClose={() => setAdding(false)} members={members} rate={rate} presetInviter={inviterId} />
    </div>
  );
}
