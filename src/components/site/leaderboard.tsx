import Link from "next/link";
import { Trophy } from "lucide-react";
import type { LeaderboardEntry } from "@/lib/data/public";
import { cn, fmt, robux } from "@/lib/format";
import { rankFor, RANK_STYLE } from "@/lib/ranks";
import { Avatar, EmptyState } from "../ui/primitives";

const PODIUM = [
  { ring: "ring-crimson/70", glow: "shadow-[0_30px_80px_-30px_rgb(229_22_43/0.7)]", label: "1st", tint: "from-crimson/20" },
  { ring: "ring-zinc-300/50", glow: "shadow-[0_30px_80px_-40px_rgb(200_200_210/0.35)]", label: "2nd", tint: "from-zinc-300/10" },
  { ring: "ring-amber-700/50", glow: "shadow-[0_30px_80px_-40px_rgb(180_100_40/0.35)]", label: "3rd", tint: "from-amber-700/10" },
];

export function Podium({ rows }: { rows: LeaderboardEntry[] }) {
  const top = rows.slice(0, 3);
  if (!top.length) return null;
  // Rank order on mobile; 2nd · 1st · 3rd on desktop.
  const desktopOrder = ["sm:order-2", "sm:order-1", "sm:order-3"];
  return (
    <div className="grid items-end gap-3 sm:grid-cols-3">
      {top.map((r) => {
        const p = PODIUM[r.rank_position - 1];
        const rank = rankFor(r.completed_orders, r.total_spent);
        const first = r.rank_position === 1;
        return (
          <Link
            href={`/u/${encodeURIComponent(r.roblox_username)}`}
            key={r.roblox_username}
            className={cn(
              "glass relative block overflow-hidden rounded-3xl bg-gradient-to-b to-transparent p-6 text-center transition-transform duration-500 ease-[var(--ease-apple)] hover:-translate-y-0.5",
              p.tint,
              p.glow,
              top.length === 3 && desktopOrder[r.rank_position - 1],
              first && "sm:pb-10 sm:pt-9",
              first && "border-crimson/25",
            )}
          >
            <span className={cn("tabular absolute right-4 top-4 text-[12px] font-semibold", first ? "text-crimson-bright" : "text-silver-dim")}>{p.label}</span>
            <Avatar src={r.avatar} name={r.roblox_username} size={first ? 76 : 60} className={cn("mx-auto ring-2 ring-offset-4 ring-offset-[#0c0405]", p.ring)} />
            <p className="mt-4 truncate text-[15px] font-semibold">{r.roblox_username}</p>
            <span className={cn("mt-1.5 inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium", RANK_STYLE[rank.id])}>{rank.name}</span>
            <p className={cn("tabular display mt-4 font-semibold", first ? "text-[30px]" : "text-2xl")}>{robux(r.total_spent)}</p>
            <p className="tabular text-[12px] text-silver-dim">
              {fmt(r.completed_orders)} order{r.completed_orders === 1 ? "" : "s"}
            </p>
          </Link>
        );
      })}
    </div>
  );
}

export function LeaderboardTable({ rows, start = 0, compact }: { rows: LeaderboardEntry[]; start?: number; compact?: boolean }) {
  const list = rows.slice(start);
  if (!rows.length)
    return <EmptyState icon={<Trophy className="size-6" />} title="No ranked customers yet" body="The leaderboard fills up as completed orders are recorded." />;
  if (!list.length) return null;
  return (
    <div className="glass overflow-hidden rounded-2xl">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-white/[0.06] text-[12px] text-silver-dim">
          <tr>
            <th className="w-12 py-3 pl-5 font-medium">#</th>
            <th className="py-3 font-medium">Player</th>
            {!compact && <th className="hidden py-3 font-medium sm:table-cell">Rank</th>}
            <th className="hidden py-3 text-right font-medium sm:table-cell">Orders</th>
            <th className="py-3 pr-5 text-right font-medium">Spent</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.04]">
          {list.map((r) => {
            const rank = rankFor(r.completed_orders, r.total_spent);
            const podium = r.rank_position <= 3;
            return (
              <tr key={r.roblox_username} className="relative transition-colors hover:bg-white/[0.03]">
                <td className={cn("tabular py-3 pl-5 font-semibold", r.rank_position === 1 ? "text-crimson-bright" : podium ? "text-paper" : "text-silver-dim")}>{r.rank_position}</td>
                <td className="py-3">
                  <Link href={`/u/${encodeURIComponent(r.roblox_username)}`} className="flex items-center gap-3 after:absolute after:inset-0">
                    <Avatar src={r.avatar} name={r.roblox_username} size={30} className={podium ? "ring-1 ring-crimson/40" : ""} />
                    <span className="truncate font-medium">{r.roblox_username}</span>
                  </Link>
                </td>
                {!compact && (
                  <td className="hidden py-3 sm:table-cell">
                    <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-medium", RANK_STYLE[rank.id])}>{rank.name}</span>
                  </td>
                )}
                <td className="tabular hidden py-3 text-right text-silver sm:table-cell">{fmt(r.completed_orders)}</td>
                <td className="tabular py-3 pr-5 text-right font-semibold">{robux(r.total_spent)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
