import type { DiscordRole } from "@/lib/discord";
import { cn } from "@/lib/format";

/** Discord server roles as pills, tinted with the role's colour. */
export function RoleBadges({ roles, className }: { roles: DiscordRole[]; className?: string }) {
  if (!roles.length) return null;
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)} aria-label="Discord roles">
      {roles.map((r) => (
        <li
          key={r.id}
          className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium text-paper"
          style={{ borderColor: r.color ? `${r.color}55` : "rgb(255 255 255 / 0.12)", background: r.color ? `${r.color}1a` : "rgb(255 255 255 / 0.04)" }}
        >
          <span className="size-2 rounded-full" style={{ background: r.color ?? "#80838e" }} />
          {r.name}
        </li>
      ))}
    </ul>
  );
}
