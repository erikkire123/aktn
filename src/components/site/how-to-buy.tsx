import { DISCORD } from "@/lib/config";

const STEPS = [
  { title: "Pick what you want", body: "Browse the marketplace and add items to your order slip, or pick one product and choose Buy." },
  { title: "Join the Discord", body: "Join discord.gg/aktn. If the invite doesn't work, use the backup link in the footer." },
  { title: "Open a purchase ticket", body: "Open a ticket in the server and paste your order. Include your Roblox username and payment method (Gamepass or Premium)." },
  { title: "Wait for official instructions", body: "Staff confirm the final price and send payment instructions in your ticket. Never pay before that." },
  { title: "Pay, then receive", body: "Once your payment is verified, your Yen, crates or items are delivered in-game." },
];

/** A genuine sequence, so it's numbered. */
export function HowToBuy() {
  return (
    <ol className="grid gap-3 md:grid-cols-5">
      {STEPS.map((s, i) => (
        <li key={s.title} className="glass rounded-2xl p-5">
          <span className="tabular flex size-7 items-center justify-center rounded-full border border-white/12 text-[12px] font-semibold text-silver">{i + 1}</span>
          <p className="mt-4 text-[14px] font-semibold">{s.title}</p>
          <p className="mt-1 text-[13px] leading-relaxed text-silver-dim">{s.body.replace("discord.gg/aktn", DISCORD.primary.replace("https://", ""))}</p>
        </li>
      ))}
    </ol>
  );
}
