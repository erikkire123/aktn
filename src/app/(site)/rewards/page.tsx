import { Check } from "lucide-react";
import { DiscordCTA } from "@/components/site/discord-cta";
import { PageHeader } from "@/components/site/page-header";
import { RankTrack } from "@/components/site/rank-track";
import { SectionHeading } from "@/components/ui/primitives";


const RULES = [
  "Only successful (completed) orders count towards your rank.",
  "Your rank updates as soon as staff record your completed order.",
  "Paying with Roblox Plus? Your rank discount still applies on top of the 30% Plus discount.",
  "Log in with Discord to see your rank, and your discount on every price in the shop.",
];

export default function RewardsPage() {
  return (
    <>
      <PageHeader title="Customer rewards" sub="We appreciate every customer who supports AKTN STORE. The more you support us, the more you save!" />
      <RankTrack />

      <section className="mt-20 grid gap-10 lg:grid-cols-2">
        <div>
          <SectionHeading title="How it works" />
          <ul className="space-y-3">
            {RULES.map((r) => (
              <li key={r} className="flex gap-3 text-[15px] leading-relaxed text-silver">
                <Check className="mt-1 size-4 shrink-0 text-crimson" />
                {r}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <SectionHeading title="Example" sub="A Returning Customer (2 completed orders) paying with Roblox Plus." />
          <div className="glass rounded-2xl p-5 text-[14px]">
            <dl className="tabular space-y-2">
              <Row k="Hakari Aura" v="2,000 R$" />
              <Row k="Plus −30% (no Roblox tax)" v="−600 R$" accent />
              <Row k="Returning Customer −5%" v="−70 R$" accent />
              <div className="flex justify-between border-t border-white/[0.06] pt-2 font-semibold">
                <dt>You pay</dt>
                <dd>1,330 R$</dd>
              </div>
            </dl>
            <p className="mt-4 text-[13px] text-silver-dim">
              Once this order is completed their lifetime spend passes 1,000 R$, which makes them a VIP Customer with 10% off future orders.
            </p>
          </div>
        </div>
      </section>

      <div className="mt-20">
        <DiscordCTA title="Start earning rewards" body="Your first completed order makes you a Customer with 3% off your next purchase." />
      </div>
    </>
  );
}

function Row({ k, v, accent }: { k: string; v: string; accent?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className="text-silver-dim">{k}</dt>
      <dd className={accent ? "text-crimson-bright" : "text-paper"}>{v}</dd>
    </div>
  );
}
