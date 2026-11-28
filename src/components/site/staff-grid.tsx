import { Crown } from "lucide-react";
import type { StaffWithAvatar } from "@/lib/data/public";
import { discordUserUrl } from "@/lib/config";
import { cn } from "@/lib/format";
import { Avatar, EmptyState } from "../ui/primitives";
import { DiscordIcon } from "./discord-icon";

export function StaffGrid({ staff }: { staff: StaffWithAvatar[] }) {
  const owners = staff.filter((s) => s.is_owner);
  const team = staff.filter((s) => !s.is_owner);
  if (!staff.length) return <EmptyState title="Team coming soon" body="Staff profiles are managed from the dashboard." />;
  return (
    <div className="space-y-3">
      {owners.map((o) => (
        <div key={o.id} className="glass relative flex flex-col items-center gap-5 overflow-hidden rounded-3xl border-crimson/20 bg-[radial-gradient(70%_120%_at_0%_50%,rgb(229_22_43/0.14),transparent_70%)] p-6 sm:flex-row sm:p-7">
          <Avatar src={o.resolvedAvatar} name={o.display_name} size={84} className="ring-2 ring-crimson/60 ring-offset-4 ring-offset-[#0c0405]" />
          <div className="flex-1 text-center sm:text-left">
            <div className="flex items-center justify-center gap-2 sm:justify-start">
              <h3 className="display text-2xl font-semibold">{o.display_name}</h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-crimson px-2 py-0.5 text-[11px] font-semibold text-white">
                <Crown className="size-3" /> {o.position}
              </span>
            </div>
            <p className="mt-1.5 max-w-lg text-[14px] leading-relaxed text-silver">{o.description || "Founder of AKTN STORE. Handles stock, pricing and the store's biggest deals."}</p>
          </div>
          {o.discord_id && <DiscordRef id={o.discord_id} />}
        </div>
      ))}
      {team.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {team.map((s) => (
            <div key={s.id} className="glass flex items-center gap-4 rounded-2xl p-4">
              <Avatar src={s.resolvedAvatar} name={s.display_name} size={52} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold">{s.display_name}</p>
                <p className="text-[12px] text-silver-dim">{s.position}</p>
                {s.description && <p className="mt-1 line-clamp-2 text-[12.5px] leading-snug text-silver">{s.description}</p>}
              </div>
              {s.discord_id && <DiscordRef id={s.discord_id} small />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DiscordRef({ id, small }: { id: string; small?: boolean }) {
  return (
    <a
      href={discordUserUrl(id)}
      target="_blank"
      rel="noopener noreferrer"
      title={`Discord ID ${id}`}
      className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 text-silver transition hover:border-[#5865F2]/60 hover:bg-[#5865F2]/15 hover:text-paper", small ? "p-2" : "px-3.5 py-2 text-[13px]")}
      aria-label="View Discord profile"
    >
      <DiscordIcon className="size-4" />
      {!small && "Discord profile"}
    </a>
  );
}
