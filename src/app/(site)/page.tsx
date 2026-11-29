import Link from "next/link";
import { DiscordCTA } from "@/components/site/discord-cta";
import { Hero } from "@/components/site/hero";
import { LeaderboardTable } from "@/components/site/leaderboard";
import { FeaturedGrid } from "@/components/site/marketplace";
import { RankTrack } from "@/components/site/rank-track";
import { QuickLinks } from "@/components/site/quick-links";
import { ProfileSearch } from "@/components/site/profile-search";
import { PurchaseFeed } from "@/components/site/purchase-feed";
import { recentPurchases } from "@/lib/data/community";
import { StatsStrip } from "@/components/site/stats-strip";
import { Testimonials } from "@/components/site/testimonials";
import { Avatar, SectionHeading } from "@/components/ui/primitives";
import { getCatalogue, getLeaderboard, getStaff, getStats, getTestimonials } from "@/lib/data/public";

export const revalidate = 60;

const more = (href: string, label: string) => (
  <Link href={href} className="text-[13px] font-medium text-silver transition-colors hover:text-paper">
    {label}
  </Link>
);

export default async function Home() {
  const [catalogue, stats, board, staff, reviews, feed] = await Promise.all([getCatalogue(), getStats(), getLeaderboard(6), getStaff(), getTestimonials(), recentPurchases(6)]);

  return (
    <>
      <Hero />
      <QuickLinks categories={catalogue.categories} products={catalogue.products} />
      <div className="mt-6">
        <StatsStrip stats={stats.data} />
      </div>

      {catalogue.products.some((p) => p.featured && catalogue.categories.find((c) => c.id === p.category_id)?.slug !== "yen") && (
        <section className="mt-24">
          <SectionHeading title="Featured" sub="Popular picks from the shop." action={more("/marketplace", "Open the shop")} />
          <FeaturedGrid categories={catalogue.categories} products={catalogue.products} />
        </section>
      )}

      <section className="mt-24">
        <SectionHeading
          title="The more you buy, the more you save"
          sub="Every completed order moves you up a rank, and your rank discount stacks with Plus. Log in to see yours."
          action={more("/rewards", "How rewards work")}
        />
        <RankTrack />
      </section>

      <section className="mt-24 grid gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <SectionHeading title="Recent purchases" sub="What people are buying right now." action={more("/community", "Community")} />
          <PurchaseFeed items={feed} compact />
        </div>
        <div>
          <SectionHeading title="Top spenders" sub="Our biggest supporters." action={more("/leaderboard", "Full leaderboard")} />
          <LeaderboardTable rows={board.data} compact />
        </div>
      </section>

      <section className="mt-24 overflow-hidden rounded-[28px] border border-white/[0.07] bg-[radial-gradient(60%_120%_at_50%_0%,rgb(229_22_43/0.14),transparent_70%)] px-6 py-12 text-center sm:px-10">
        <h2 className="display text-[28px] font-semibold sm:text-[34px]">Look anyone up</h2>
        <p className="mx-auto mt-2 max-w-md text-[15px] text-silver-dim">Every member of the AKTN Discord has a profile with their roles, badges and orders.</p>
        <ProfileSearch className="mx-auto mt-7 max-w-xl text-left" />
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {staff.data.slice(0, 4).map((s) => (
            <Link key={s.id} href={`/u/${encodeURIComponent(s.discordUsername ?? s.display_name)}`} className="glass flex items-center gap-2 rounded-full py-1 pl-1 pr-3.5 text-[13px] transition hover:border-white/20">
              <Avatar src={s.resolvedAvatar} name={s.display_name} size={26} />
              {s.display_name}
              <span className={s.is_owner ? "text-[11px] text-crimson-bright" : "text-[11px] text-silver-dim"}>{s.position}</span>
            </Link>
          ))}
        </div>
      </section>

      {reviews.data.length > 0 && (
        <section className="mt-24">
          <SectionHeading title="What customers say" />
          <Testimonials items={reviews.data} />
        </section>
      )}

      <div className="mt-24">
        <DiscordCTA />
      </div>
    </>
  );
}
