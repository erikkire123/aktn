"use client";
import { Download, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { MemberRow } from "@/lib/data/members";
import { cn, date, fmt, robux } from "@/lib/format";
import { useSort } from "@/lib/use-sort";
import { buttonClass } from "../ui/button";
import { Avatar, Badge } from "../ui/primitives";
import { SortTh } from "./sort-th";

type Filter = "all" | "attributed" | "unattributed" | "inviters" | "owed" | "customers" | "left";
const PAGE = 100;

export function MembersTable({ rows }: { rows: MemberRow[] }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [shown, setShown] = useState(PAGE);
  const counts = useMemo(
    () => ({
      all: rows.length,
      attributed: rows.filter((r) => r.invitedById).length,
      unattributed: rows.filter((r) => r.inServer && !r.invitedById).length,
      inviters: rows.filter((r) => r.invitesMade > 0).length,
      owed: rows.filter((r) => r.owedYen > 0).length,
      customers: rows.filter((r) => r.customerId).length,
      left: rows.filter((r) => !r.inServer).length,
    }),
    [rows],
  );
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase().replace(/^@/, "");
    return rows.filter((r) => {
      const f =
        filter === "all" ||
        (filter === "attributed" && r.invitedById) ||
        (filter === "unattributed" && r.inServer && !r.invitedById) ||
        (filter === "inviters" && r.invitesMade > 0) ||
        (filter === "owed" && r.owedYen > 0) ||
        (filter === "customers" && r.customerId) ||
        (filter === "left" && !r.inServer);
      return f && (!t || [r.name, r.username ?? "", r.id, r.invitedByName ?? "", r.roblox ?? ""].some((s) => s.toLowerCase().includes(t)));
    });
  }, [rows, q, filter]);
  const { sorted, sort, toggle } = useSort(filtered, { key: "joinedAt", dir: "desc" });

  const chips: { id: Filter; label: string }[] = [
    { id: "all", label: "Everyone" },
    { id: "attributed", label: "Invited by someone" },
    { id: "unattributed", label: "No inviter recorded" },
    { id: "inviters", label: "Has invited" },
    { id: "owed", label: "Owed Yen" },
    { id: "customers", label: "Customers" },
    { id: "left", label: "Left the server" },
  ];

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {chips.map((c) => (
          <button
            key={c.id}
            onClick={() => (setFilter(c.id), setShown(PAGE))}
            className={cn("rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors", filter === c.id ? "border-white/15 bg-white/[0.1] text-paper" : "border-white/[0.06] text-silver-dim hover:text-silver")}
          >
            {c.label} <span className="tabular ml-1 text-[11px] text-white/35">{counts[c.id]}</span>
          </button>
        ))}
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/30" />
          <input value={q} onChange={(e) => (setQ(e.target.value), setShown(PAGE))} placeholder="Search name, @username, ID, inviter, Roblox" className="field !py-2 pl-9" />
        </div>
        <a href="/admin/export/members" className={buttonClass("ghost", "sm")}>
          <Download className="size-4" /> Export CSV
        </a>
      </div>
      <div className="glass overflow-x-auto rounded-2xl">
        <table className="tabular w-full min-w-[980px] text-[13px]">
          <thead className="border-b border-white/[0.06]">
            <tr>
              <SortTh label="Member" active={sort.key === "name"} dir={sort.dir} onClick={() => toggle("name")} />
              <SortTh label="Joined" active={sort.key === "joinedAt"} dir={sort.dir} onClick={() => toggle("joinedAt")} />
              <SortTh label="Invited by" active={sort.key === "invitedByName"} dir={sort.dir} onClick={() => toggle("invitedByName")} />
              <SortTh label="Invites" active={sort.key === "invitesMade"} dir={sort.dir} onClick={() => toggle("invitesMade")} className="text-right" />
              <SortTh label="Owed" active={sort.key === "owedYen"} dir={sort.dir} onClick={() => toggle("owedYen")} className="text-right" />
              <SortTh label="Roblox" active={sort.key === "roblox"} dir={sort.dir} onClick={() => toggle("roblox")} />
              <SortTh label="Spent" active={sort.key === "spent"} dir={sort.dir} onClick={() => toggle("spent")} className="text-right" />
              <SortTh label="Orders" active={sort.key === "orders"} dir={sort.dir} onClick={() => toggle("orders")} className="text-right" />
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {sorted.slice(0, shown).map((r) => (
              <tr key={r.id} className="hover:bg-white/[0.02]">
                <td className="max-w-[240px] px-4 py-2">
                  <Link href={`/admin/invites/${r.id}`} className="flex items-center gap-2.5 hover:opacity-85">
                    <Avatar src={r.avatar} name={r.name} size={28} />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 truncate font-medium">
                        {r.name}
                        {!r.inServer && <Badge tone="muted">left</Badge>}
                      </span>
                      <span className="block truncate text-[11.5px] text-silver-dim">{r.username ? `@${r.username}` : r.id}</span>
                    </span>
                  </Link>
                </td>
                <td className="whitespace-nowrap px-4 py-2 text-silver">{date(r.joinedAt)}</td>
                <td className="px-4 py-2">
                  {r.invitedById ? (
                    <Link href={`/admin/invites/${r.invitedById}`} className="hover:underline">
                      {r.invitedByName}
                    </Link>
                  ) : (
                    <span className="text-white/30">—</span>
                  )}
                </td>
                <td className="px-4 py-2 text-right font-semibold">{r.invitesMade || <span className="font-normal text-white/30">0</span>}</td>
                <td className={cn("px-4 py-2 text-right", r.owedYen > 0 ? "font-semibold text-amber-200" : "text-white/30")}>{r.owedYen > 0 ? `${fmt(r.owedYen)} ¥` : "—"}</td>
                <td className="px-4 py-2">
                  {r.customerId ? (
                    <Link href={`/admin/customers/${r.customerId}`} className="hover:underline">
                      {r.roblox}
                    </Link>
                  ) : (
                    <span className="text-white/30">—</span>
                  )}
                </td>
                <td className="px-4 py-2 text-right">{r.spent ? robux(r.spent) : <span className="text-white/30">—</span>}</td>
                <td className="px-4 py-2 text-right">{r.orders || <span className="text-white/30">—</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center justify-between border-t border-white/[0.05] px-4 py-2.5 text-[12px] text-silver-dim">
          <span>
            {Math.min(shown, sorted.length)} of {sorted.length} shown
          </span>
          {shown < sorted.length && (
            <button onClick={() => setShown((s) => s + PAGE * 2)} className="text-paper hover:underline">
              Show more
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
