import { Crown } from "lucide-react";
import { RANKS } from "@/lib/ranks";
import { cn } from "@/lib/format";

/** The four loyalty ranks as a progression ladder. */
export function RankTrack({ compact }: { compact?: boolean }) {
  return (
    <ol className={cn("relative grid gap-3", compact ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-4")}>
      {!compact && <div aria-hidden className="absolute left-0 right-0 top-[38px] hidden h-px bg-gradient-to-r from-white/5 via-white/15 to-crimson/60 lg:block" />}
      {RANKS.map((r, i) => {
        const vip = r.id === "vip";
        return (
          <li
            key={r.id}
            className={cn(
              "glass relative rounded-2xl p-5",
              vip && "border-crimson/30 bg-[linear-gradient(180deg,rgb(229_22_43/0.10),rgb(255_255_255/0.015))] shadow-[0_20px_60px_-30px_rgb(229_22_43/0.55)]",
            )}
          >
            <div className="flex items-center justify-between">
              <span
                className={cn(
                  "tabular relative z-10 flex size-9 items-center justify-center rounded-full border text-[13px] font-semibold",
                  vip ? "border-crimson/50 bg-crimson text-white" : "border-white/12 bg-oxblood-900 text-silver",
                )}
              >
                {vip ? <Crown className="size-4" /> : i + 1}
              </span>
              <span className={cn("tabular display text-[28px] font-semibold leading-none", vip ? "text-paper" : "text-silver")}>
                {r.discount}
                <span className="text-base">%</span>
              </span>
            </div>
            <p className="mt-5 text-[15px] font-semibold text-paper">{r.name}</p>
            <p className="mt-1 text-[13px] text-silver-dim">{r.requirement}</p>
          </li>
        );
      })}
    </ol>
  );
}
