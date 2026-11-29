"use client";
import { useState } from "react";
import { saveCustomerRoles } from "@/app/admin/_actions/settings";
import type { DiscordRole } from "@/lib/discord";
import { cn } from "@/lib/format";
import { rankFromRoleNames } from "@/lib/ranks";
import { useAction } from "@/lib/use-action";
import { Button } from "../ui/button";

export function RolePicker({ roles, selected }: { roles: DiscordRole[]; selected: string[] }) {
  const [picked, setPicked] = useState<string[]>(selected);
  const { run, pending } = useAction();
  const dirty = picked.slice().sort().join() !== selected.slice().sort().join();
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <div>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {roles.map((r) => {
          const on = picked.includes(r.id);
          return (
            <li key={r.id}>
              <label className={cn("flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-colors", on ? "border-crimson/50 bg-crimson/[0.07]" : "border-white/[0.07] hover:border-white/15", r.managed && "opacity-50")}>
                <input type="checkbox" className="accent-[#e5162b]" checked={on} onChange={() => toggle(r.id)} disabled={r.managed} />
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: r.color ?? "#80838e" }} />
                <span className="min-w-0 flex-1 truncate text-[13.5px]">{r.name}</span>
                {r.managed && <span className="text-[11px] text-silver-dim">bot</span>}
                {rankFromRoleNames([r.name]) && <span className="tabular rounded-full bg-white/[0.06] px-2 py-0.5 text-[11px] text-silver">{rankFromRoleNames([r.name])!.discount}% off</span>}
              </label>
            </li>
          );
        })}
      </ul>
      <div className="mt-5 flex items-center gap-3">
        <Button onClick={() => run(() => saveCustomerRoles(picked))} loading={pending} disabled={!dirty}>
          Save roles
        </Button>
        <span className="text-[13px] text-silver-dim">{picked.length} selected</span>
      </div>
    </div>
  );
}
