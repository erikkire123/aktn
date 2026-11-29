import Link from "next/link";
import { DiscordCTA } from "@/components/site/discord-cta";
import { LeaderboardTable, Podium } from "@/components/site/leaderboard";
import { PageHeader } from "@/components/site/page-header";
import { ProfileSearch } from "@/components/site/profile-search";
import { PurchaseFeed } from "@/components/site/purchase-feed";
import { Avatar } from "@/components/ui/primitives";
import { communityMembers, customersByRank, recentPurchases } from "@/lib/data/community";
import { MemberDirectory } from "@/components/site/member-directory";
import { getLeaderboard } from "@/lib/data/public";
import { cn } from "@/lib/format";
import { RANKS, RANK_STYLE } from "@/lib/ranks";

export const revalidate = 60;

export default async function CommunityPage() {
  const [board, feed, byRank, dir] = await Promise.all([getLeaderboard(10), recentPurchases(12), customersByRank(), communityMembers()]);
  const vips = byRank.members.filter((m) => m.rank === "vip");

  return (
    <>
      <PageHeader title="Community" sub="Look up anyone in the AKTN Discord, see what people are buying, and who's on top." />
      <ProfileSearch className="max-w-2xl" />

      <div className="mt-14 grid gap-10 lg:grid-cols-[1.15fr_1fr]">
        <section>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="display text-[24px] font-semibold">Recent purchases</h2>
            <span className="flex items-center gap-1.5 text-[12px] text-silver-dim">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400/60" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
              </span>
              Live from completed orders
            </span>
          </div>
          <PurchaseFeed items={feed} />
        </section>

        <section>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="display text-[24px] font-semibold">Top spenders</h2>
            <Link href="/leaderboard" className="text-[13px] text-silver hover:text-paper">
              Full leaderboard
            </Link>
          </div>
          <LeaderboardTable rows={board.data.slice(0, 8)} compact />
        </section>
      </div>

      {dir.members.length > 0 && (
        <section className="mt-16">
          <h2 className="display mb-1.5 text-[24px] font-semibold">Members</h2>
          <p className="mb-5 text-[14px] text-silver-dim">{dir.filtered ? "Everyone in the AKTN Discord with a customer role." : "Everyone in the AKTN Discord."} Tap anyone to see their profile.</p>
          <MemberDirectory members={dir.members} roles={dir.roles} />
        </section>
      )}

      <section className="mt-16">
        <h2 className="display mb-1.5 text-[24px] font-semibold">Customers by rank</h2>
        <p className="mb-5 text-[14px] text-silver-dim">Everyone with a completed order, grouped by loyalty rank.</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[...RANKS].reverse().map((r) => (
            <div key={r.id} className={cn("glass rounded-2xl p-4", r.id === "vip" && "border-crimson/25 bg-[linear-gradient(180deg,rgb(229_22_43/0.08),transparent)]")}>
              <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-medium", RANK_STYLE[r.id])}>{r.name}</span>
              <p className="tabular display mt-4 text-[30px] font-semibold leading-none">{byRank.counts[r.id]}</p>
              <p className="mt-1 text-[12px] text-silver-dim">{r.discount}% off every order</p>
            </div>
          ))}
        </div>

        {vips.length > 0 && (
          <div className="mt-6">
            <h3 className="mb-3 text-[15px] font-semibold">VIP customers</h3>
            <ul className="flex flex-wrap gap-2">
              {vips.map((v) => (
                <li key={v.username}>
                  <Link href={`/u/${encodeURIComponent(v.username)}`} className="glass flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4 text-[13.5px] font-medium transition hover:border-white/20">
                    <Avatar name={v.username} size={28} className="ring-1 ring-crimson/50" />
                    {v.username}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {board.data.length >= 3 && (
        <section className="mt-16 hidden md:block">
          <h2 className="display mb-5 text-[24px] font-semibold">The podium</h2>
          <Podium rows={board.data} />
        </section>
      )}

      <div className="mt-20">
        <DiscordCTA title="Join the community" body="Chat with other players, catch restocks first and open purchase tickets in the AKTN Discord." />
      </div>
    </>
  );
}
