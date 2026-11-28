"use client";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { cn, date, timeAgo } from "@/lib/format";
import { actionLabel, actionTone, formatValue } from "@/lib/log-format";
import type { ActivityLog } from "@/lib/types";
import { Badge, EmptyState } from "../ui/primitives";

export function ActivityList({ rows, compact }: { rows: ActivityLog[]; compact?: boolean }) {
  if (!rows.length) return <EmptyState title="No activity yet" body="Every change made in the dashboard is recorded here." className="border-none py-8" />;
  return (
    <ul className="divide-y divide-white/[0.05]">
      {rows.map((r) => (
        <Row key={r.id} r={r} compact={compact} />
      ))}
    </ul>
  );
}

function Row({ r, compact }: { r: ActivityLog; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const keys = Array.from(new Set([...Object.keys(r.before ?? {}), ...Object.keys(r.after ?? {})]));
  const expandable = keys.length > 0 && !compact;
  return (
    <li className="py-2.5">
      <button disabled={!expandable} onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-3 text-left disabled:cursor-default">
        <Badge tone={actionTone(r.action)} className="shrink-0">
          {actionLabel(r.action)}
        </Badge>
        <span className="min-w-0 flex-1 truncate text-[13px] text-paper">{r.entity_label ?? "—"}</span>
        {!compact && <span className="hidden shrink-0 text-[12px] text-silver-dim sm:inline">{r.actor_name ?? "System"}</span>}
        <time className="shrink-0 text-[12px] text-silver-dim" title={date(r.created_at, true)} dateTime={r.created_at}>
          {compact ? timeAgo(r.created_at) : date(r.created_at, true)}
        </time>
        {expandable && <ChevronDown className={cn("size-4 shrink-0 text-silver-dim transition-transform", open && "rotate-180")} />}
      </button>
      {open && (
        <div className="mt-2.5 overflow-x-auto rounded-xl border border-white/[0.06] bg-black/25">
          <table className="w-full text-[12px]">
            <thead className="text-left text-silver-dim">
              <tr>
                <th className="px-3 py-2 font-medium">Field</th>
                {r.before && <th className="px-3 py-2 font-medium">Before</th>}
                {r.after && <th className="px-3 py-2 font-medium">After</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {keys.map((k) => (
                <tr key={k}>
                  <td className="whitespace-nowrap px-3 py-1.5 font-mono text-silver">{k}</td>
                  {r.before && <td className="px-3 py-1.5 text-red-200/80">{formatValue(r.before[k])}</td>}
                  {r.after && <td className="px-3 py-1.5 text-emerald-200/90">{formatValue(r.after[k])}</td>}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t border-white/[0.05] px-3 py-1.5 text-[11px] text-silver-dim">
            By {r.actor_name ?? "System"} {r.actor_discord_id && <span className="font-mono">({r.actor_discord_id})</span>}
          </p>
        </div>
      )}
    </li>
  );
}
