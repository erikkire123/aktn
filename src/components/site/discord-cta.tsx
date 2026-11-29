import { DISCORD } from "@/lib/config";
import { buttonClass } from "../ui/button";
import { DiscordIcon } from "./discord-icon";

export function DiscordCTA({ title = "Every order starts in Discord", body = "Join the server, open a purchase ticket and a staff member will confirm your price and payment details." }: { title?: string; body?: string }) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/[0.07] bg-[radial-gradient(80%_120%_at_0%_0%,rgb(229_22_43/0.18),transparent_60%),linear-gradient(180deg,rgb(255_255_255/0.03),rgb(255_255_255/0.01))] px-6 py-10 sm:px-10">
      <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
        <div className="max-w-xl">
          <h2 className="display text-2xl font-semibold sm:text-[28px]">{title}</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-silver">{body}</p>
        </div>
        <div className="flex shrink-0 flex-col items-stretch gap-2.5 text-center">
          <a href={DISCORD.primary} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "lg")}>
            <DiscordIcon className="size-[18px]" /> Join the AKTN Discord
          </a>
          <a href={DISCORD.fallback} target="_blank" rel="noopener noreferrer" className="text-[12px] text-silver-dim underline-offset-4 hover:text-paper hover:underline">
            Invite not working? Use the backup link
          </a>
        </div>
      </div>
    </section>
  );
}
