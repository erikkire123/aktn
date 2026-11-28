import { Notice, PageHeader } from "@/components/site/page-header";

export const metadata = { title: "Trading rules" };

const RULES = [
  {
    title: "No going first",
    points: ["AKTN STORE does not go first when buying or selling items.", "The buyer or seller must send their payment or item first.", "No exceptions unless a trusted middleman is agreed upon."],
  },
  {
    title: "Payment methods & discounts",
    points: ["All listed prices include the 30% Gamepass surcharge.", "Payments through Roblox Premium receive a 30% discount.", "Agree on the payment method and final price before purchasing."],
  },
  {
    title: "Payment confirmation",
    points: ["Payment is always confirmed as received before the item is delivered.", "Screenshots alone do not count as proof of payment."],
  },
  { title: "No refunds", points: ["All completed trades and purchases are final unless an issue is caused by AKTN STORE."] },
  { title: "Respect", points: ["Treat everyone respectfully.", "Scamming, chargebacks and fake payment proofs are not tolerated."] },
];

export default function RulesPage() {
  return (
    <>
      <PageHeader title="Trading rules" sub="Short and strict, so every deal stays safe for both sides." />
      <Notice>By purchasing or trading with AKTN STORE, you agree to these rules.</Notice>
      <ol className="mt-6 space-y-3">
        {RULES.map((r, i) => (
          <li key={r.title} className="glass grid gap-4 rounded-2xl p-6 sm:grid-cols-[56px_1fr]">
            <span className="tabular display text-[28px] font-semibold leading-none text-white/25">{i + 1}</span>
            <div>
              <h2 className="text-[17px] font-semibold">{r.title}</h2>
              <ul className="mt-2 space-y-1.5 text-[14px] leading-relaxed text-silver">
                {r.points.map((p) => (
                  <li key={p} className="flex gap-2.5">
                    <span className="mt-2 size-1 shrink-0 rounded-full bg-crimson" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}
