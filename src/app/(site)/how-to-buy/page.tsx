import { DiscordCTA } from "@/components/site/discord-cta";
import { HowToBuy } from "@/components/site/how-to-buy";
import { Notice, PageHeader } from "@/components/site/page-header";

export const metadata = { title: "How to buy" };

export default function HowToBuyPage() {
  return (
    <>
      <PageHeader title="How to buy" sub="There's no checkout on this site — every order is confirmed by a staff member in a Discord ticket." />
      <HowToBuy />
      <div className="mt-6">
        <Notice>Never send Robux before a staff member gives you official instructions inside your ticket. Staff will never DM you first asking for payment.</Notice>
      </div>
      <div className="mt-20">
        <DiscordCTA />
      </div>
    </>
  );
}
