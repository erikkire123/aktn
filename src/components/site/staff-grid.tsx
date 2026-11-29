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
        <article key={o.id} className="glass relative overflow-hidden rounded-3xl border-crimson/20">
          <div aria-hidden className="absolute inset-x-0 top-0 h-28 bg-[radial-gradient(80%_140%_at_20%_0%,rgb(229_22_43/0.35),transparent_70%)]" />
          <div className="relative flex flex-col items-center gap-5 p-6 text-center sm:flex-row sm:items-center sm:p-8 sm:text-left">
            <Avatar src={o.resolvedAvatar} name={o.display_name} size={104} className="ring-2 ring-crimson/70 ring-offset-4 ring-offset-[#0c0405]" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <h2 className="display text-[28px] font-semibold leading-tight">{o.display_name}</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-crimson px-2.5 py-0.5 text-[12px] font-semibold text-white">
                  <Crown className="size-3.5" /> {o.position}
                </span>
              </div>
              {o.discordUsername && <p className="mt-0.5 text-[14px] text-silver-dim">@{o.discordUsername}</p>}
              <p className="mt-3 max-w-lg text-[14.5px] leading-relaxed text-silver">{o.description || "Founder of AKTN STORE. Handles stock, pricing and the store's biggest deals."}</p>
            </div>
            {o.discord_id && <DiscordRef id={o.discord_id} />}
          </div>
        </article>
      ))}
      {team.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {team.map((s) => (
            <article key={s.id} className="glass flex flex-col items-center rounded-3xl p-6 text-center">
              <Avatar src={s.resolvedAvatar} name={s.display_name} size={76} className="ring-1 ring-white/15 ring-offset-4 ring-offset-[#0c0405]" />
              <h3 className="mt-4 max-w-full truncate text-[17px] font-semibold">{s.display_name}</h3>
              {s.discordUsername && <p className="max-w-full truncate text-[13px] text-silver-dim">@{s.discordUsername}</p>}
              <span className="mt-2 rounded-full border border-white/10 px-2.5 py-0.5 text-[11.5px] font-medium text-silver">{s.position}</span>
              {s.description && <p className="mt-3 line-clamp-3 text-[13px] leading-relaxed text-silver">{s.description}</p>}
              {s.discord_id && (
                <div className="mt-auto pt-5">
                  <DiscordRef id={s.discord_id} small />
                </div>
              )}
            </article>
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
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 text-silver transition hover:border-[#5865F2]/60 hover:bg-[#5865F2]/15 hover:text-paper",
        small ? "px-3 py-1.5 text-[12.5px]" : "px-4 py-2 text-[13px]",
      )}
    >
      <DiscordIcon className="size-4" />
      {small ? "Profile" : "Discord profile"}
    </a>
  );
}
