"use client";
import { Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { CommunityMember } from "@/lib/data/community";
import { cn } from "@/lib/format";
import { Avatar } from "../ui/primitives";

const PAGE = 48;

export function MemberDirectory({ members, roles }: { members: CommunityMember[]; roles: { id: string; name: string; color: string | null }[] }) {
  const [role, setRole] = useState<string>("all");
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    members.forEach((m) => m.roles.forEach((r) => (c[r.id] = (c[r.id] ?? 0) + 1)));
    return c;
  }, [members]);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase().replace(/^@/, "");
    return members.filter((m) => (role === "all" || m.roles.some((r) => r.id === role)) && (!t || m.name.toLowerCase().includes(t) || m.username.toLowerCase().includes(t)));
  }, [members, role, q]);

  return (
    <div>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex flex-1 gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]" role="tablist" aria-label="Filter by role">
          <Chip active={role === "all"} onClick={() => (setRole("all"), setShown(PAGE))} label="Everyone" count={members.length} />
          {roles.map((r) => (
            <Chip key={r.id} active={role === r.id} onClick={() => (setRole(r.id), setShown(PAGE))} label={r.name} count={counts[r.id] ?? 0} color={r.color} />
          ))}
        </div>
        <div className="relative sm:w-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/30" />
          <input value={q} onChange={(e) => (setQ(e.target.value), setShown(PAGE))} placeholder="Filter members" className="field !rounded-full !py-2 pl-9" aria-label="Filter members" />
        </div>
      </div>

      {list.length === 0 ? (
        <p className="glass rounded-2xl px-5 py-8 text-center text-[14px] text-silver-dim">No members match.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {list.slice(0, shown).map((m) => {
            const top = m.roles[0];
            return (
              <li key={m.username}>
                <Link href={`/u/${encodeURIComponent(m.username)}`} className="glass group flex items-center gap-3 rounded-2xl p-3 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-white/15">
                  <Avatar src={m.avatar} name={m.name} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium">{m.name}</span>
                    {top ? (
                      <span className="flex items-center gap-1.5 truncate text-[12px] text-silver-dim">
                        <span className="size-1.5 shrink-0 rounded-full" style={{ background: top.color ?? "#80838e" }} />
                        {top.name}
                      </span>
                    ) : (
                      <span className="block truncate text-[12px] text-silver-dim">@{m.username}</span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {shown < list.length && (
        <div className="mt-4 text-center">
          <button onClick={() => setShown((s) => s + PAGE)} className="glass rounded-full px-5 py-2 text-[13px] font-medium text-silver hover:bg-white/[0.08] hover:text-paper">
            Show more ({list.length - shown} left)
          </button>
        </div>
      )}
    </div>
  );
}

function Chip({ active, onClick, label, count, color }: { active: boolean; onClick: () => void; label: string; count: number; color?: string | null }) {
  return (
    <button
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn("flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors", active ? "border-white/15 bg-white/[0.1] text-paper" : "border-white/[0.06] text-silver-dim hover:text-silver")}
    >
      {color !== undefined && <span className="size-2 rounded-full" style={{ background: color ?? "#80838e" }} />}
      {label}
      <span className="tabular text-[11px] text-white/35">{count}</span>
    </button>
  );
}
