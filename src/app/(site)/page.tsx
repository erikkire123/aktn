import Link from "next/link";
import { DiscordCTA } from "@/components/site/discord-cta";
import { Hero } from "@/components/site/hero";
import { LeaderboardTable } from "@/components/site/leaderboard";
import { FeaturedGrid } from "@/components/site/marketplace";
import { RankTrack } from "@/components/site/rank-track";
import { QuickLinks } from "@/components/site/quick-links";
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
  const [catalogue, stats, board, staff, reviews] = await Promise.all([getCatalogue(), getStats(), getLeaderboard(5), getStaff(), getTestimonials()]);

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

      <section className="mt-24 grid gap-10 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <SectionHeading title="Top spenders" sub="Our biggest supporters, from completed orders." action={more("/leaderboard", "Full leaderboard")} />
          <LeaderboardTable rows={board.data} compact />
        </div>
        <div>
          <SectionHeading title="The team" sub="Real people handle every ticket." action={more("/team", "Meet the team")} />
          <ul className="glass divide-y divide-white/[0.05] rounded-2xl">
            {staff.data.map((s) => (
              <li key={s.id} className="flex items-center gap-3 px-4 py-3">
                <Avatar src={s.resolvedAvatar} name={s.display_name} size={36} className={s.is_owner ? "ring-1 ring-crimson/60" : ""} />
                <span className="flex-1 truncate text-sm font-medium">{s.display_name}</span>
                <span className={s.is_owner ? "text-[12px] font-medium text-crimson-bright" : "text-[12px] text-silver-dim"}>{s.position}</span>
              </li>
            ))}
            {!staff.data.length && <li className="px-4 py-6 text-center text-[13px] text-silver-dim">Team profiles coming soon.</li>}
          </ul>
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
