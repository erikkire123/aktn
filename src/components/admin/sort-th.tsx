"use client";
import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/format";

export function SortTh({ label, active, dir, onClick, className }: { label: string; active: boolean; dir: "asc" | "desc"; onClick: () => void; className?: string }) {
  return (
    <th className={cn("whitespace-nowrap px-4 py-2.5 text-left text-[12px] font-medium text-silver-dim", className)} aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}>
      <button onClick={onClick} className={cn("inline-flex items-center gap-1 hover:text-paper", active && "text-paper")}>
        {label}
        {active && (dir === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
      </button>
    </th>
  );
}
