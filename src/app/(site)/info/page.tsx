import { BadgePercent, Handshake, Layers, Scale, ShieldCheck, Users, Zap } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { DiscordCTA } from "@/components/site/discord-cta";
import { DiscordIcon } from "@/components/site/discord-icon";
import { HowToBuy } from "@/components/site/how-to-buy";
import { Notice, PageHeader } from "@/components/site/page-header";
import { ButtonLink } from "@/components/ui/button";
import { RobuxIcon } from "@/components/ui/primitives";
import { DISCORD, discordUserUrl } from "@/lib/config";
import { INFO_SECTIONS } from "@/lib/nav";
import { discountAmount, PLUS_DISCOUNT } from "@/lib/pricing";


const RULES = [
  { title: "No going first", points: ["AKTN STORE does not go first when buying or selling items.", "The buyer or seller must send their payment or item first.", "No exceptions unless a trusted middleman is agreed upon."] },
  { title: "Payment methods & discounts", points: ["All listed prices include the 30% Gamepass surcharge.", "Payments through Roblox Plus receive a 30% discount, because Plus transfers skip Roblox's 30% tax.", "Agree on the payment method and final price before purchasing."] },
  { title: "Payment confirmation", points: ["Payment is always confirmed as received before the item is delivered.", "Screenshots alone do not count as proof of payment."] },
  { title: "No refunds", points: ["All completed trades and purchases are final unless an issue is caused by AKTN STORE."] },
  { title: "Respect", points: ["Treat everyone respectfully.", "Scamming, chargebacks and fake payment proofs are not tolerated."] },
];

const NOTICES = [
  "Always confirm your payment method before completing a purchase.",
  "Never send payment before receiving official instructions in your purchase ticket.",
  "Payments are verified before Yen, crates or items are delivered.",
  "Middlemen are used for all Gamepass transactions.",
];

export default function InfoPage() {
  return (
    <>
      <PageHeader title="Info" sub="Everything you need before you buy — in one place." />

      <nav className="sticky top-[68px] z-30 -mx-4 mb-12 px-4 py-2 sm:-mx-5 sm:px-5" aria-label="On this page">
        <div className="glass-strong flex gap-1 overflow-x-auto rounded-2xl p-2 [scrollbar-width:none]">
          {INFO_SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="shrink-0 rounded-xl px-3.5 py-2 text-[13.5px] font-medium text-silver-dim transition-colors hover:bg-white/[0.06] hover:text-paper">
              {s.label}
            </a>
          ))}
          <Link href="/team" className="ml-auto shrink-0 rounded-xl px-3.5 py-2 text-[13.5px] font-medium text-silver-dim transition-colors hover:bg-white/[0.06] hover:text-paper">
            <Users className="mr-1.5 inline size-4" />
            Team
          </Link>
        </div>
      </nav>

      <div className="space-y-24">
        <Section id="how-to-buy" title="How to buy" sub="There's no checkout on this site — every order is confirmed by staff in a Discord ticket.">
          <HowToBuy />
          <div className="mt-4">
            <Notice>Never send Robux before a staff member gives you official instructions inside your ticket. Staff will never DM you first asking for payment.</Notice>
          </div>
        </Section>

        <Section id="payments" title="Payments" sub="Two ways to pay in Robux. Agree on the method and final price in your ticket before paying.">
          <div className="grid gap-3 md:grid-cols-2">
            <Method icon={<RobuxIcon className="size-7 text-silver" />} title="Robux via Gamepass" points={["Accepted payment method.", "Listed prices already include the 30% Roblox transaction fee.", "Every Gamepass transaction uses a trusted middleman for extra security."]} />
            <Method
              highlight="30% off"
              icon={<BadgePercent className="size-7 text-silver" />}
              title="Robux via Roblox Plus"
              points={["Accepted payment method.", "30% off listed prices — Plus transfers skip Roblox's 30% tax, so you don't pay it.", "Your loyalty rank discount still applies on top.", "Mention Plus when you open your purchase ticket."]}
            />
          </div>
          <div className="glass mt-3 overflow-x-auto rounded-2xl">
            <table className="tabular w-full min-w-[380px] text-left text-sm">
              <thead className="border-b border-white/[0.06] text-[12px] text-silver-dim">
                <tr>
                  <th className="px-5 py-3 font-medium">Example</th>
                  <th className="px-5 py-3 text-right font-medium">Gamepass</th>
                  <th className="px-5 py-3 text-right font-medium">−30%</th>
                  <th className="px-5 py-3 text-right font-medium">Plus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {(
                  [
                    ["100k ¥", 195],
                    ["Headless", 800],
                    ["Hakari Aura", 2000],
                  ] as const
                ).map(([n, price]) => {
                  const off = discountAmount(price, PLUS_DISCOUNT);
                  return (
                    <tr key={n}>
                      <td className="px-5 py-3">{n}</td>
                      <td className="px-5 py-3 text-right text-silver">{price.toLocaleString("en-US")} R$</td>
                      <td className="px-5 py-3 text-right text-crimson-bright">−{off.toLocaleString("en-US")} R$</td>
                      <td className="px-5 py-3 text-right font-semibold">{(price - off).toLocaleString("en-US")} R$</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-3">
            <Notice>
              <ul className="space-y-2">
                {NOTICES.map((n) => (
                  <li key={n} className="flex gap-2.5">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-crimson-bright" />
                    {n}
                  </li>
                ))}
              </ul>
            </Notice>
          </div>
        </Section>

        <Section id="rules" title="Trading rules" sub="By purchasing or trading with AKTN STORE, you agree to these rules.">
          <ol className="grid gap-3 md:grid-cols-2">
            {RULES.map((r, i) => (
              <li key={r.title} className={`glass rounded-2xl p-5 ${i === RULES.length - 1 ? "md:col-span-2" : ""}`}>
                <div className="flex items-center gap-3">
                  <span className="tabular flex size-7 shrink-0 items-center justify-center rounded-full border border-white/12 text-[12px] font-semibold text-silver">{i + 1}</span>
                  <h3 className="text-[16px] font-semibold">{r.title}</h3>
                </div>
                <ul className="mt-3 space-y-1.5 text-[14px] leading-relaxed text-silver">
                  {r.points.map((p) => (
                    <li key={p} className="flex gap-2.5">
                      <span className="mt-2 size-1 shrink-0 rounded-full bg-crimson" />
                      {p}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="sell" title="Sell to us" sub="AKTN STORE also buys items from players to grow its stock. DM AKTN with the details below.">
          <div className="grid gap-3 lg:grid-cols-[1.1fr_1fr]">
            <div className="glass rounded-3xl p-6">
              <div className="space-y-2 rounded-2xl border border-white/[0.06] bg-black/30 p-5 font-mono text-[13px] leading-relaxed">
                <p>
                  <span className="text-crimson-bright">Item Name:</span> <span className="text-silver">what are you selling?</span>
                </p>
                <p>
                  <span className="text-crimson-bright">Asking Price:</span> <span className="text-silver">your desired price, in Yen only</span>
                </p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <ButtonLink href={DISCORD.primary} external>
                  <DiscordIcon className="size-4" /> Join the Discord
                </ButtonLink>
                <ButtonLink href={discordUserUrl(DISCORD.ownerId)} external variant="secondary">
                  Message AKTN
                </ButtonLink>
              </div>
              <p className="mt-4 text-[12px] text-silver-dim">Only deal with AKTN&apos;s real account — Discord ID {DISCORD.ownerId}.</p>
            </div>
            <ul className="grid grid-cols-2 gap-3">
              {[
                { icon: Zap, title: "Quick and easy deals" },
                { icon: Handshake, title: "Competitive offers" },
                { icon: Layers, title: "Bulk purchases welcome" },
                { icon: Scale, title: "Fair negotiations" },
              ].map((p) => (
                <li key={p.title} className="glass flex flex-col justify-between rounded-2xl p-5">
                  <p.icon className="size-5 text-crimson" />
                  <p className="mt-6 text-[14px] font-medium">{p.title}</p>
                </li>
              ))}
            </ul>
          </div>
        </Section>
      </div>

      <div className="mt-24">
        <DiscordCTA />
      </div>
    </>
  );
}

function Section({ id, title, sub, children }: { id: string; title: string; sub?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-36">
      <h2 className="display text-[26px] font-semibold sm:text-[32px]">{title}</h2>
      {sub && <p className="mb-6 mt-1.5 max-w-2xl text-[15px] leading-relaxed text-silver-dim">{sub}</p>}
      {children}
    </section>
  );
}

function Method({ icon, title, points, highlight }: { icon: ReactNode; title: string; points: string[]; highlight?: string }) {
  return (
    <div className={`glass rounded-3xl p-6 ${highlight ? "border-crimson/25 bg-[linear-gradient(180deg,rgb(229_22_43/0.08),transparent)]" : ""}`}>
      <div className="flex items-center justify-between">
        {icon}
        {highlight && <span className="rounded-full bg-crimson px-2.5 py-1 text-[12px] font-semibold text-white">{highlight}</span>}
      </div>
      <h3 className="display mt-5 text-xl font-semibold">{title}</h3>
      <ul className="mt-3 space-y-2 text-[14px] leading-relaxed text-silver">
        {points.map((p) => (
          <li key={p} className="flex gap-2.5">
            <span className="mt-2 size-1 shrink-0 rounded-full bg-white/40" />
            {p}
          </li>
        ))}
      </ul>
    </div>
  );
}
