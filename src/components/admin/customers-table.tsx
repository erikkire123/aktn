"use client";
import { EyeOff, Search, UserPlus, Users } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { cn, date, compactYen, robux } from "@/lib/format";
import { RANKS, rankFor, RANK_STYLE, type RankId } from "@/lib/ranks";
import type { CustomerStats } from "@/lib/types";
import { Button } from "../ui/button";
import { Avatar, EmptyState } from "../ui/primitives";
import { CustomerDialog } from "./customer-dialog";
import { Td, Th } from "./ui";

type Sort = "spent" | "orders" | "recent" | "name" | "joined";

export function CustomersTable({ customers, canManage }: { customers: CustomerStats[]; canManage: boolean }) {
  const [q, setQ] = useState("");
  const [rank, setRank] = useState<RankId | "all">("all");
  const [sort, setSort] = useState<Sort>("spent");
  const [adding, setAdding] = useState(false);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return customers
      .map((c) => ({ ...c, rank: rankFor(c.completed_orders, Number(c.total_spent)) }))
      .filter((c) => (rank === "all" || c.rank.id === rank) && (!term || [c.roblox_username, c.discord_username ?? "", c.discord_id ?? "", String(c.roblox_user_id ?? "")].some((s) => s.toLowerCase().includes(term))))
      .sort((a, b) => {
        if (sort === "orders") return b.completed_orders - a.completed_orders;
        if (sort === "recent") return (b.last_purchase_at ?? "").localeCompare(a.last_purchase_at ?? "");
        if (sort === "name") return a.roblox_username.localeCompare(b.roblox_username);
        if (sort === "joined") return b.created_at.localeCompare(a.created_at);
        return Number(b.total_spent) - Number(a.total_spent);
      });
  }, [customers, q, rank, sort]);

  return (
    <>
      <div className="mb-4 flex flex-col gap-2 md:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/30" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search username, Discord, user ID…" className="field pl-9" aria-label="Search customers" />
        </div>
        <select value={rank} onChange={(e) => setRank(e.target.value as RankId | "all")} className="field md:!w-48" aria-label="Filter by rank">
          <option value="all">All ranks</option>
          <option value="none">New (no completed orders)</option>
          {RANKS.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field md:!w-48" aria-label="Sort customers">
          <option value="spent">Most spent</option>
          <option value="orders">Most orders</option>
          <option value="recent">Recent purchase</option>
          <option value="joined">Recently added</option>
          <option value="name">Name</option>
        </select>
        <a href="/admin/export/customers" className="glass inline-flex h-10 items-center justify-center rounded-full px-4 text-sm font-medium text-silver hover:bg-white/[0.08] hover:text-paper">
          Export CSV
        </a>
        {canManage && (
          <Button onClick={() => setAdding(true)}>
            <UserPlus className="size-4" /> Add customer
          </Button>
        )}
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={<Users className="size-6" />} title={customers.length ? "No customers match" : "No customers yet"} body={customers.length ? "Try a different search or rank." : "Add a customer or create an order to get started."} />
      ) : (
        <div className="glass overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[760px] text-[13px]">
            <thead className="border-b border-white/[0.06]">
              <tr>
                <Th>Customer</Th>
                <Th>Rank</Th>
                <Th className="text-right">Orders</Th>
                <Th className="text-right">Spent</Th>
                <Th className="text-right">Yen</Th>
                <Th>Last purchase</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {rows.map((c) => (
                <tr key={c.id} className="relative transition-colors hover:bg-white/[0.025]">
                  <Td>
                    <Link href={`/admin/customers/${c.id}`} className="flex items-center gap-3 after:absolute after:inset-0">
                      <Avatar name={c.roblox_username} size={30} />
                      <span>
                        <span className="flex items-center gap-1.5 font-medium">
                          {c.roblox_username}
                          {c.hide_from_leaderboard && <EyeOff className="size-3.5 text-silver-dim" aria-label="Hidden from leaderboard" />}
                        </span>
                        <span className="block text-[11.5px] text-silver-dim">{c.discord_username ?? c.discord_id ?? "No Discord on file"}</span>
                      </span>
                    </Link>
                  </Td>
                  <Td>
                    <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-medium", RANK_STYLE[c.rank.id])}>{c.rank.name}</span>
                  </Td>
                  <Td className="tabular text-right">{c.completed_orders}</Td>
                  <Td className="tabular text-right font-semibold">{robux(c.total_spent)}</Td>
                  <Td className="tabular text-right text-silver">{compactYen(c.total_yen)}</Td>
                  <Td className="text-silver">{date(c.last_purchase_at)}</Td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t border-white/[0.05] px-4 py-2.5 text-[12px] text-silver-dim">
            {rows.length} of {customers.length} customers
          </p>
        </div>
      )}
      <CustomerDialog open={adding} onClose={() => setAdding(false)} />
    </>
  );
}
