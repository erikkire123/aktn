"use client";
import { Download, FileUp, Plus, RefreshCw, Search, Trash2, Undo2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { addInvite, deleteInvite, importInvites, setInviteReward, syncFromDiscord, undoRedemption, updateInvite } from "@/app/admin/_actions/invites";
import { parseCsv } from "@/lib/csv";
import type { MemberLite } from "@/lib/data/invites";
import { cn, date, fmt } from "@/lib/format";
import type { Invite, InviteRedemption, InviterStats, InviteStatus } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { useSort } from "@/lib/use-sort";
import { Button, buttonClass } from "../ui/button";
import { ConfirmDialog, Dialog } from "../ui/dialog";
import { Avatar, Badge, EmptyState, Label } from "../ui/primitives";
import { Segmented } from "../ui/segmented";
import { MemberPicker } from "./member-picker";
import { SortTh } from "./sort-th";

const yen = (n: number) => `${fmt(n)} ¥`;
export const STATUS_TONE: Record<InviteStatus, "green" | "red" | "muted"> = { valid: "green", fake: "red", left: "muted" };
export const STATUS_LABEL: Record<InviteStatus, string> = { valid: "Valid", fake: "Fake", left: "Left" };

export function InvitesBoard({
  inviters,
  invites,
  redemptions,
  members,
  rate,
}: {
  inviters: InviterStats[];
  invites: Invite[];
  redemptions: InviteRedemption[];
  members: MemberLite[];
  rate: number;
}) {
  const [tab, setTab] = useState<"inviters" | "invites" | "redemptions">("inviters");
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  const avatars = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "inviters", label: `Inviters ${inviters.length}` },
            { value: "invites", label: `All invites ${invites.length}` },
            { value: "redemptions", label: `Redemptions ${redemptions.length}` },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <RewardSetting rate={rate} />
          <SyncButton />
          <Button variant="secondary" onClick={() => setImporting(true)}>
            <FileUp className="size-4" /> Import CSV
          </Button>
          <Button onClick={() => setAdding(true)}>
            <Plus className="size-4" /> Add invite
          </Button>
        </div>
      </div>

      {tab === "inviters" && <InvitersTable rows={inviters} avatars={avatars} />}
      {tab === "invites" && <InviteLog rows={invites} avatars={avatars} />}
      {tab === "redemptions" && <RedemptionsTable rows={redemptions} />}

      <AddInviteDialog open={adding} onClose={() => setAdding(false)} members={members} rate={rate} />
      <ImportDialog open={importing} onClose={() => setImporting(false)} members={members} rate={rate} />
    </>
  );
}

function SyncButton() {
  const { run, pending } = useAction();
  return (
    <Button variant="secondary" disabled={pending} onClick={() => run(() => syncFromDiscord())} title="Reads “Invited by” from Discord's member list and adds any missing invites">
      <RefreshCw className={cn("size-4", pending && "animate-spin")} /> {pending ? "Syncing…" : "Sync from Discord"}
    </Button>
  );
}

/* ----------------------------- Inviters ----------------------------- */

function InvitersTable({ rows, avatars }: { rows: InviterStats[]; avatars: Map<string, MemberLite> }) {
  const [q, setQ] = useState("");
  const [owedOnly, setOwedOnly] = useState(false);
  const filtered = rows.filter((r) => (!owedOnly || r.owed_yen > 0) && (!q.trim() || (r.inviter_name + r.inviter_id + (avatars.get(r.inviter_id)?.username ?? "")).toLowerCase().includes(q.trim().toLowerCase())));
  const { sorted, sort, toggle } = useSort(filtered, { key: "valid_invites", dir: "desc" });
  if (!rows.length) return <EmptyState title="No invites recorded yet" body="Add an invite by hand or import a CSV from Invite Tracker's /exportinvitedlist." />;
  return (
    <div>
      <Toolbar q={q} setQ={setQ} placeholder="Search inviters" exportHref="/admin/export/inviters">
        <label className="flex items-center gap-2 text-[13px] text-silver">
          <input type="checkbox" className="accent-[#e5162b]" checked={owedOnly} onChange={(e) => setOwedOnly(e.target.checked)} />
          Owed Yen only
        </label>
      </Toolbar>
      <div className="glass overflow-x-auto rounded-2xl">
        <table className="tabular w-full min-w-[820px] text-[13px]">
          <thead className="border-b border-white/[0.06]">
            <tr>
              <SortTh label="Inviter" active={sort.key === "inviter_name"} dir={sort.dir} onClick={() => toggle("inviter_name")} />
              <SortTh label="Valid" active={sort.key === "valid_invites"} dir={sort.dir} onClick={() => toggle("valid_invites")} className="text-right" />
              <SortTh label="Fake" active={sort.key === "fake_invites"} dir={sort.dir} onClick={() => toggle("fake_invites")} className="text-right" />
              <SortTh label="Left" active={sort.key === "left_invites"} dir={sort.dir} onClick={() => toggle("left_invites")} className="text-right" />
              <SortTh label="Earned" active={sort.key === "earned_yen"} dir={sort.dir} onClick={() => toggle("earned_yen")} className="text-right" />
              <SortTh label="Redeemed" active={sort.key === "redeemed_yen"} dir={sort.dir} onClick={() => toggle("redeemed_yen")} className="text-right" />
              <SortTh label="Owed" active={sort.key === "owed_yen"} dir={sort.dir} onClick={() => toggle("owed_yen")} className="text-right" />
              <SortTh label="Last invite" active={sort.key === "last_invite_at"} dir={sort.dir} onClick={() => toggle("last_invite_at")} />
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {sorted.map((r) => {
              const m = avatars.get(r.inviter_id);
              return (
                <tr key={r.inviter_id} className="relative hover:bg-white/[0.025]">
                  <td className="px-4 py-2.5">
                    <Link href={`/admin/invites/${r.inviter_id}`} className="flex items-center gap-2.5 after:absolute after:inset-0">
                      <Avatar src={m?.avatar} name={m?.name ?? r.inviter_name ?? "?"} size={28} />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{m?.name ?? (r.inviter_name || r.inviter_id)}</span>
                        <span className="block truncate text-[11.5px] text-silver-dim">{m ? `@${m.username}` : r.inviter_id}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold">{r.valid_invites}</td>
                  <td className="px-4 py-2.5 text-right text-silver-dim">{r.fake_invites || ""}</td>
                  <td className="px-4 py-2.5 text-right text-silver-dim">{r.left_invites || ""}</td>
                  <td className="px-4 py-2.5 text-right">{yen(r.earned_yen)}</td>
                  <td className="px-4 py-2.5 text-right text-silver">{yen(r.redeemed_yen)}</td>
                  <td className={cn("px-4 py-2.5 text-right font-semibold", r.owed_yen > 0 ? "text-amber-200" : "text-silver-dim")}>{r.owed_yen > 0 ? yen(r.owed_yen) : "—"}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-silver">{date(r.last_invite_at)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ----------------------------- Invite log ----------------------------- */

export function InviteLog({ rows, avatars, compact }: { rows: Invite[]; avatars: Map<string, MemberLite>; compact?: boolean }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | InviteStatus>("all");
  const [redeemed, setRedeemed] = useState<"all" | "yes" | "no">("all");
  const [del, setDel] = useState<Invite | null>(null);
  const { run, pending } = useAction();
  const filtered = rows
    .filter((r) => status === "all" || r.status === status)
    .filter((r) => redeemed === "all" || (redeemed === "yes" ? !!r.redemption_id : !r.redemption_id))
    .filter((r) => {
      const t = q.trim().toLowerCase();
      if (!t) return true;
      return [r.inviter_name, r.invited_name, r.inviter_id, r.invited_id, avatars.get(r.inviter_id)?.username ?? "", avatars.get(r.invited_id)?.username ?? "", r.notes].some((s) => s.toLowerCase().includes(t));
    })
    .map((r) => ({ ...r, when: r.joined_at ?? r.created_at, redeemed: r.redemption_id ? 1 : 0 }));
  const { sorted, sort, toggle } = useSort(filtered, { key: "when", dir: "desc" });
  if (!rows.length) return <EmptyState title="No invites yet" />;

  const who = (id: string, fallback: string) => {
    const m = avatars.get(id);
    return (
      <Link href={`/admin/invites/${id}`} className="flex items-center gap-2 hover:opacity-80">
        <Avatar src={m?.avatar} name={m?.name ?? fallback ?? "?"} size={24} />
        <span className="truncate">{m?.name ?? (fallback || id)}</span>
      </Link>
    );
  };

  return (
    <div>
      {!compact && (
        <Toolbar q={q} setQ={setQ} placeholder="Search names, IDs, notes" exportHref="/admin/export/invites">
          <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="field !w-auto !py-2 text-[13px]" aria-label="Status">
            <option value="all">Any status</option>
            <option value="valid">Valid</option>
            <option value="fake">Fake</option>
            <option value="left">Left</option>
          </select>
          <select value={redeemed} onChange={(e) => setRedeemed(e.target.value as typeof redeemed)} className="field !w-auto !py-2 text-[13px]" aria-label="Redeemed">
            <option value="all">Redeemed or not</option>
            <option value="no">Not redeemed</option>
            <option value="yes">Redeemed</option>
          </select>
        </Toolbar>
      )}
      <div className="glass overflow-x-auto rounded-2xl">
        <table className="tabular w-full min-w-[860px] text-[13px]">
          <thead className="border-b border-white/[0.06]">
            <tr>
              <SortTh label="Inviter" active={sort.key === "inviter_name"} dir={sort.dir} onClick={() => toggle("inviter_name")} />
              <SortTh label="Invited" active={sort.key === "invited_name"} dir={sort.dir} onClick={() => toggle("invited_name")} />
              <SortTh label="Joined" active={sort.key === "when"} dir={sort.dir} onClick={() => toggle("when")} />
              <SortTh label="Status" active={sort.key === "status"} dir={sort.dir} onClick={() => toggle("status")} />
              <SortTh label="Reward" active={sort.key === "reward_yen"} dir={sort.dir} onClick={() => toggle("reward_yen")} className="text-right" />
              <SortTh label="Redeemed" active={sort.key === "redeemed"} dir={sort.dir} onClick={() => toggle("redeemed")} />
              <th className="px-4 py-2.5 text-left text-[12px] font-medium text-silver-dim">Source</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {sorted.map((r) => (
              <tr key={r.id} className="hover:bg-white/[0.02]">
                <td className="max-w-[180px] px-4 py-2">{who(r.inviter_id, r.inviter_name)}</td>
                <td className="max-w-[180px] px-4 py-2">{who(r.invited_id, r.invited_name)}</td>
                <td className="whitespace-nowrap px-4 py-2 text-silver">{r.joined_at ? date(r.joined_at) : <span className="text-white/30">added {date(r.created_at)}</span>}</td>
                <td className="px-4 py-2">
                  <select
                    aria-label="Invite status"
                    value={r.status}
                    disabled={pending || !!r.redemption_id}
                    title={r.redemption_id ? "Redeemed — undo the redemption to change" : undefined}
                    onChange={(e) => run(() => updateInvite(r.id, { status: e.target.value as InviteStatus }))}
                    className={cn(
                      "rounded-lg border bg-transparent px-2 py-1 text-[12px] font-medium outline-none disabled:opacity-70",
                      r.status === "valid" ? "border-emerald-400/25 text-emerald-200" : r.status === "fake" ? "border-red-400/25 text-red-200" : "border-white/10 text-silver-dim",
                    )}
                  >
                    <option value="valid">Valid</option>
                    <option value="fake">Fake</option>
                    <option value="left">Left</option>
                  </select>
                </td>
                <td className={cn("px-4 py-2 text-right", r.status === "valid" ? "" : "text-white/30 line-through")}>{yen(r.reward_yen)}</td>
                <td className="px-4 py-2">{r.redemption_id ? <Badge tone="blue">Redeemed</Badge> : r.status === "valid" ? <Badge tone="amber">Owed</Badge> : <span className="text-white/30">—</span>}</td>
                <td className="px-4 py-2 text-[12px] text-silver-dim">{r.source === "discord" ? `Discord${r.invite_code ? ` · ${r.invite_code}` : ""}` : r.source === "import" ? "CSV import" : r.source === "bot" ? "Bot" : "Manual"}</td>
                <td className="px-2 py-2 text-right">
                  <button onClick={() => setDel(r)} disabled={!!r.redemption_id} className="rounded-lg p-1.5 text-silver-dim hover:bg-white/5 hover:text-red-300 disabled:opacity-25" aria-label="Remove invite">
                    <Trash2 className="size-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="border-t border-white/[0.05] px-4 py-2.5 text-[12px] text-silver-dim">
          {filtered.length} of {rows.length} invites
        </p>
      </div>
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        loading={pending}
        title="Remove this invite?"
        body={`${del?.inviter_name || del?.inviter_id} → ${del?.invited_name || del?.invited_id}. The removal is kept in the activity log.`}
        confirmLabel="Remove"
        onConfirm={async () => {
          if (!del) return;
          const r = await run(() => deleteInvite(del.id));
          if (r.ok) setDel(null);
        }}
      />
    </div>
  );
}

/* ----------------------------- Redemptions ----------------------------- */

export function RedemptionsTable({ rows, compact }: { rows: InviteRedemption[]; compact?: boolean }) {
  const [undo, setUndo] = useState<InviteRedemption | null>(null);
  const { run, pending } = useAction();
  const { sorted, sort, toggle } = useSort(rows, { key: "created_at", dir: "desc" });
  if (!rows.length) return <EmptyState title="Nothing redeemed yet" body="When someone cashes in their invites, mark them as redeemed from their inviter page." className={compact ? "py-8" : undefined} />;
  return (
    <div>
      {!compact && (
        <div className="mb-3 flex justify-end">
          <a href="/admin/export/redemptions" className={buttonClass("ghost", "sm")}>
            <Download className="size-4" /> Export CSV
          </a>
        </div>
      )}
      <div className="glass overflow-x-auto rounded-2xl">
        <table className="tabular w-full min-w-[680px] text-[13px]">
          <thead className="border-b border-white/[0.06]">
            <tr>
              <SortTh label="Date" active={sort.key === "created_at"} dir={sort.dir} onClick={() => toggle("created_at")} />
              {!compact && <SortTh label="Inviter" active={sort.key === "inviter_name"} dir={sort.dir} onClick={() => toggle("inviter_name")} />}
              <SortTh label="Invites" active={sort.key === "invites_count"} dir={sort.dir} onClick={() => toggle("invites_count")} className="text-right" />
              <SortTh label="Yen paid" active={sort.key === "yen"} dir={sort.dir} onClick={() => toggle("yen")} className="text-right" />
              <SortTh label="By" active={sort.key === "created_by_name"} dir={sort.dir} onClick={() => toggle("created_by_name")} />
              <th className="px-4 py-2.5 text-left text-[12px] font-medium text-silver-dim">Notes</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {sorted.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap px-4 py-2.5 text-silver">{date(r.created_at, true)}</td>
                {!compact && (
                  <td className="px-4 py-2.5">
                    <Link href={`/admin/invites/${r.inviter_id}`} className="font-medium hover:underline">
                      {r.inviter_name || r.inviter_id}
                    </Link>
                  </td>
                )}
                <td className="px-4 py-2.5 text-right">{r.invites_count}</td>
                <td className="px-4 py-2.5 text-right font-semibold">{yen(r.yen)}</td>
                <td className="px-4 py-2.5 text-silver">{r.created_by_name ?? "—"}</td>
                <td className="max-w-[260px] truncate px-4 py-2.5 text-silver-dim">{r.notes}</td>
                <td className="px-2 py-2 text-right">
                  <Button size="sm" variant="ghost" onClick={() => setUndo(r)}>
                    <Undo2 className="size-3.5" /> Undo
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ConfirmDialog
        open={!!undo}
        onClose={() => setUndo(null)}
        loading={pending}
        title="Undo this redemption?"
        body={`The ${undo?.invites_count} invite(s) go back to "owed" (${yen(undo?.yen ?? 0)}). Use this if it was marked by mistake. It's recorded in the activity log.`}
        confirmLabel="Undo redemption"
        onConfirm={async () => {
          if (!undo) return;
          const r = await run(() => undoRedemption(undo.id));
          if (r.ok) setUndo(null);
        }}
      />
    </div>
  );
}

/* ----------------------------- Toolbar ----------------------------- */

function Toolbar({ q, setQ, placeholder, exportHref, children }: { q: string; setQ: (v: string) => void; placeholder: string; exportHref: string; children?: React.ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <div className="relative min-w-[220px] flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/30" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} className="field !py-2 pl-9" />
      </div>
      {children}
      <a href={exportHref} className={buttonClass("ghost", "sm")}>
        <Download className="size-4" /> Export CSV
      </a>
    </div>
  );
}

/* ----------------------------- Reward setting ----------------------------- */

function RewardSetting({ rate }: { rate: number }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState(String(rate));
  const { run, pending } = useAction();
  return (
    <>
      <button onClick={() => (setV(String(rate)), setOpen(true))} className="glass inline-flex h-10 items-center gap-2 rounded-full px-4 text-[13px] text-silver hover:bg-white/[0.08] hover:text-paper">
        <span className="text-silver-dim">Per invite</span>
        <span className="tabular font-semibold text-paper">{yen(rate)}</span>
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        size="sm"
        title="Yen per invite"
        description="Applies to invites recorded from now on. Invites already recorded keep the amount they were given."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              loading={pending}
              onClick={async () => {
                const r = await run(() => setInviteReward(Math.round(Number(v.replace(/[^\d]/g, "")) || 0)));
                if (r.ok) setOpen(false);
              }}
            >
              Save
            </Button>
          </>
        }
      >
        <Label htmlFor="rate">Yen per valid invite</Label>
        <input id="rate" inputMode="numeric" className="field tabular" value={v} onChange={(e) => setV(e.target.value.replace(/[^\d]/g, ""))} />
        <p className="tabular mt-2 text-[12px] text-silver-dim">{fmt(Number(v) || 0)} Yen</p>
      </Dialog>
    </>
  );
}

/* ----------------------------- Add invite ----------------------------- */

export function AddInviteDialog({ open, onClose, members, rate, presetInviter }: { open: boolean; onClose: () => void; members: MemberLite[]; rate: number; presetInviter?: string }) {
  const [inviter, setInviter] = useState({ id: presetInviter ?? "", name: "" });
  const [invited, setInvited] = useState({ id: "", name: "" });
  const [status, setStatus] = useState<InviteStatus>("valid");
  const [useJoin, setUseJoin] = useState(true);
  const [notes, setNotes] = useState("");
  const { run, pending } = useAction();
  const joined = members.find((m) => m.id === invited.id)?.joinedAt ?? null;

  const reset = () => {
    setInvited({ id: "", name: "" });
    setNotes("");
    setStatus("valid");
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Add invite"
      description={`Valid invites earn ${yen(rate)}.`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={pending}
            disabled={!inviter.id || !invited.id}
            onClick={async () => {
              const r = await run(() =>
                addInvite({ inviter_id: inviter.id, inviter_name: inviter.name, invited_id: invited.id, invited_name: invited.name, joined_at: useJoin && joined ? joined : null, status, notes }),
              );
              if (r.ok) {
                reset();
                onClose();
              }
            }}
          >
            Save invite
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <Label>Invited by</Label>
          <MemberPicker members={members} value={inviter.id} onChange={(id, name) => setInviter({ id, name })} exclude={invited.id} placeholder="Who sent the invite?" />
        </div>
        <div>
          <Label>Who joined</Label>
          <MemberPicker members={members} value={invited.id} onChange={(id, name) => setInvited({ id, name })} exclude={inviter.id} placeholder="Who joined with it?" />
          {joined && (
            <label className="mt-2 flex items-center gap-2 text-[12.5px] text-silver">
              <input type="checkbox" className="accent-[#e5162b]" checked={useJoin} onChange={(e) => setUseJoin(e.target.checked)} />
              Use their server join date ({date(joined)})
            </label>
          )}
        </div>
        <div>
          <Label>Status</Label>
          <Segmented
            value={status}
            onChange={setStatus}
            options={[
              { value: "valid", label: "Valid" },
              { value: "fake", label: "Fake" },
              { value: "left", label: "Left" },
            ]}
          />
        </div>
        <div>
          <Label hint="optional">Notes</Label>
          <input className="field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. invited via TikTok" />
        </div>
      </div>
    </Dialog>
  );
}

/* ----------------------------- Import CSV ----------------------------- */

interface ParsedRow {
  invited_id: string;
  joined_at: string | null;
  fake: boolean;
}

function parseInviteCsv(text: string): { rows: ParsedRow[]; error: string | null } {
  const table = parseCsv(text.trim());
  if (!table.length) return { rows: [], error: "The file is empty." };
  const header = table[0].map((h) => h.trim().toLowerCase());
  const hasHeader = header.some((h) => /user_?id|joined|fake/.test(h));
  const idCol = hasHeader ? header.findIndex((h) => h === "user_id" || h === "userid" || h === "id") : 0;
  const joinCol = hasHeader ? header.findIndex((h) => h.startsWith("joined")) : -1;
  const fakeCol = hasHeader ? header.findIndex((h) => h === "fake") : -1;
  if (idCol < 0) return { rows: [], error: "Couldn't find a user_id column. Use the CSV from Invite Tracker's /exportinvitedlist, or a list of Discord IDs." };
  const rows = (hasHeader ? table.slice(1) : table)
    .map((r) => ({
      invited_id: (r[idCol] ?? "").replace(/\D/g, ""),
      joined_at: joinCol >= 0 && r[joinCol]?.trim() ? r[joinCol].trim() : null,
      fake: fakeCol >= 0 ? /^(true|yes|1)$/i.test((r[fakeCol] ?? "").trim()) : false,
    }))
    .filter((r) => /^\d{15,21}$/.test(r.invited_id));
  return { rows, error: rows.length ? null : "No Discord IDs found in the file." };
}

function ImportDialog({ open, onClose, members, rate }: { open: boolean; onClose: () => void; members: MemberLite[]; rate: number }) {
  const [inviter, setInviter] = useState({ id: "", name: "" });
  const [text, setText] = useState("");
  const { run, pending } = useAction();
  const parsed = useMemo(() => (text.trim() ? parseInviteCsv(text) : { rows: [], error: null }), [text]);
  const byId = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title="Import from Invite Tracker"
      description={
        <>
          In Discord, run <span className="font-mono text-paper">/exportinvitedlist @user</span> with Invite Tracker, download the CSV, then choose the same user below and upload it. Members already recorded are skipped. Fake ones are imported as Fake.
        </>
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={pending}
            disabled={!inviter.id || !parsed.rows.length}
            onClick={async () => {
              const r = await run(() => importInvites({ inviter_id: inviter.id, rows: parsed.rows }));
              if (r.ok) {
                setText("");
                onClose();
              }
            }}
          >
            Import {parsed.rows.length || ""} invite{parsed.rows.length === 1 ? "" : "s"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <Label>Whose invites are these?</Label>
          <MemberPicker members={members} value={inviter.id} onChange={(id, name) => setInviter({ id, name })} placeholder="The @user you exported" />
        </div>
        <div>
          <Label hint={`each valid one earns ${yen(rate)}`}>CSV file</Label>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 px-4 py-5 text-[13px] text-silver hover:border-white/30">
            <FileUp className="size-4" /> Choose a .csv file
            <input
              type="file"
              accept=".csv,text/csv,text/plain"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setText(await f.text());
                e.target.value = "";
              }}
            />
          </label>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder="…or paste the CSV / a list of Discord IDs here" className="field mt-2 resize-y font-mono text-[12px]" />
        </div>
        {parsed.error && <p className="text-[13px] text-red-300">{parsed.error}</p>}
        {parsed.rows.length > 0 && (
          <div className="rounded-xl border border-white/[0.07]">
            <p className="border-b border-white/[0.06] px-3 py-2 text-[12px] text-silver-dim">
              {parsed.rows.length} members · {parsed.rows.filter((r) => r.fake).length} marked fake · preview
            </p>
            <ul className="max-h-48 divide-y divide-white/[0.04] overflow-y-auto text-[12.5px]">
              {parsed.rows.slice(0, 50).map((r) => {
                const m = byId.get(r.invited_id);
                return (
                  <li key={r.invited_id} className="flex items-center gap-2 px-3 py-1.5">
                    <Avatar src={m?.avatar} name={m?.name ?? "?"} size={20} />
                    <span className="flex-1 truncate">{m ? m.name : <span className="font-mono text-silver-dim">{r.invited_id}</span>}</span>
                    {r.fake && <Badge tone="red">Fake</Badge>}
                    {r.joined_at && <span className="text-silver-dim">{date(r.joined_at)}</span>}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </Dialog>
  );
}
