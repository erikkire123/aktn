import { Award, Box, Crown, Gem, JapaneseYen, ShieldCheck, Sparkles, Trophy } from "lucide-react";
import type { ProfileBadge } from "@/lib/badges";
import { cn } from "@/lib/format";

const ICON: Record<string, typeof Award> = {
  staff: ShieldCheck,
  top1: Crown,
  top3: Trophy,
  top10: Trophy,
  yen10m: JapaneseYen,
  yen1m: JapaneseYen,
  crates1000: Box,
  crates100: Box,
  exclusive: Gem,
  regular: Sparkles,
};
const TONE = {
  gold: "border-amber-300/30 bg-amber-300/[0.08] text-amber-100",
  red: "border-crimson/35 bg-crimson/[0.1] text-red-100",
  silver: "border-white/15 bg-white/[0.05] text-paper",
  neutral: "border-white/10 bg-white/[0.03] text-silver",
};

export function ProfileBadges({ badges, className }: { badges: ProfileBadge[]; className?: string }) {
  if (!badges.length) return null;
  return (
    <ul className={cn("flex flex-wrap gap-2", className)} aria-label="Badges">
      {badges.map((b) => {
        const Icon = ICON[b.id] ?? Award;
        return (
          <li key={b.id} title={b.hint} className={cn("inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[12.5px] font-medium", TONE[b.tone])}>
            <Icon className="size-3.5" />
            {b.label}
          </li>
        );
      })}
    </ul>
  );
}
