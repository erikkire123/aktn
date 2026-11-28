import { BadgePercent, ShieldCheck } from "lucide-react";
import { DiscordCTA } from "@/components/site/discord-cta";
import { Notice, PageHeader } from "@/components/site/page-header";
import { RobuxIcon, SectionHeading } from "@/components/ui/primitives";
import { discountAmount, PREMIUM_DISCOUNT } from "@/lib/pricing";

export const metadata = { title: "Payment methods" };

const METHODS = [
  {
    icon: RobuxIcon,
    title: "Robux via Gamepass",
    points: ["Accepted payment method.", "Listed prices already include the 30% Roblox transaction fee.", "Every Gamepass transaction uses a trusted middleman for extra security."],
  },
  {
    icon: BadgePercent,
    title: "Robux via Roblox Premium",
    highlight: "30% off listed prices",
    points: ["Accepted payment method.", "Get an exclusive 30% discount on listed prices.", "Mention Premium when you open your purchase ticket."],
  },
];

const NOTICES = [
  "Always confirm your payment method before completing a purchase.",
  "Never send payment before receiving official instructions in your purchase ticket.",
  "Payments are verified before Yen, crates or items are delivered.",
  "Middlemen are used for all Gamepass transactions.",
];

export default function PaymentsPage() {
  return (
    <>
      <PageHeader title="Payment methods" sub="Two ways to pay in Robux. Agree on the method and final price in your ticket before paying." />
      <div className="grid gap-3 md:grid-cols-2">
        {METHODS.map((m) => (
          <div key={m.title} className={`glass rounded-3xl p-7 ${m.highlight ? "border-crimson/25 bg-[linear-gradient(180deg,rgb(229_22_43/0.08),transparent)]" : ""}`}>
            <div className="flex items-center justify-between">
              <m.icon className="size-7 text-silver" />
              {m.highlight && <span className="rounded-full bg-crimson px-2.5 py-1 text-[12px] font-semibold text-white">{m.highlight}</span>}
            </div>
            <h2 className="display mt-6 text-xl font-semibold">{m.title}</h2>
            <ul className="mt-3 space-y-2 text-[14px] leading-relaxed text-silver">
              {m.points.map((p) => (
                <li key={p} className="flex gap-2.5">
                  <span className="mt-2 size-1 shrink-0 rounded-full bg-white/40" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <section className="mt-16">
        <SectionHeading title="How the Premium discount is calculated" sub="Premium price = listed price − 30%. Half-Robux discounts round in your favour." />
        <div className="glass overflow-x-auto rounded-2xl">
          <table className="tabular w-full min-w-[420px] text-left text-sm">
            <thead className="border-b border-white/[0.06] text-[12px] text-silver-dim">
              <tr>
                <th className="px-5 py-3 font-medium">Example</th>
                <th className="px-5 py-3 text-right font-medium">Gamepass</th>
                <th className="px-5 py-3 text-right font-medium">−30%</th>
                <th className="px-5 py-3 text-right font-medium">Premium</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {[
                ["100k ¥", 195],
                ["Headless", 800],
                ["Hakari Aura", 2000],
              ].map(([n, p]) => {
                const price = p as number;
                const off = discountAmount(price, PREMIUM_DISCOUNT);
                return (
                  <tr key={n as string}>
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
      </section>

      <section className="mt-16">
        <SectionHeading title="Before you pay" />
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
      </section>

      <div className="mt-20">
        <DiscordCTA />
      </div>
    </>
  );
}
