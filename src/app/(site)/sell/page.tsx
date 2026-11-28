import { Handshake, Layers, Scale, Zap } from "lucide-react";
import { PageHeader } from "@/components/site/page-header";
import { DiscordIcon } from "@/components/site/discord-icon";
import { ButtonLink } from "@/components/ui/button";
import { DISCORD, discordUserUrl } from "@/lib/config";

export const metadata = { title: "Sell to us" };

const PERKS = [
  { icon: Zap, title: "Quick and easy deals" },
  { icon: Handshake, title: "Competitive offers" },
  { icon: Layers, title: "Bulk purchases welcome" },
  { icon: Scale, title: "Fair negotiations" },
];

export default function SellPage() {
  return (
    <>
      <PageHeader title="Sell to us" sub="AKTN STORE also buys items from players to grow its stock. Got something to sell? DM AKTN with the details below." />
      <div className="grid gap-3 lg:grid-cols-[1.1fr_1fr]">
        <div className="glass rounded-3xl p-7">
          <h2 className="text-[17px] font-semibold">What to send AKTN</h2>
          <div className="mt-4 space-y-2 rounded-2xl border border-white/[0.06] bg-black/30 p-5 font-mono text-[13px] leading-relaxed">
            <p>
              <span className="text-crimson-bright">Item Name:</span> <span className="text-silver">what are you selling?</span>
            </p>
            <p>
              <span className="text-crimson-bright">Asking Price:</span> <span className="text-silver">your desired price, in Yen only</span>
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <ButtonLink href={DISCORD.primary} external>
              <DiscordIcon className="size-4" /> Join the Discord
            </ButtonLink>
            <ButtonLink href={discordUserUrl(DISCORD.ownerId)} external variant="secondary">
              Open AKTN's profile
            </ButtonLink>
          </div>
          <p className="mt-4 text-[12px] text-silver-dim">Only deal with AKTN's real account — Discord ID {DISCORD.ownerId}.</p>
        </div>
        <ul className="grid grid-cols-2 gap-3">
          {PERKS.map((p) => (
            <li key={p.title} className="glass flex flex-col justify-between rounded-2xl p-5">
              <p.icon className="size-5 text-crimson" />
              <p className="mt-6 text-[14px] font-medium">{p.title}</p>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
