import { LeaderboardTable, Podium } from "@/components/site/leaderboard";
import { Notice, PageHeader } from "@/components/site/page-header";
import { getLeaderboard } from "@/lib/data/public";

export const revalidate = 60;
export const metadata = { title: "Top spenders" };

export default async function LeaderboardPage() {
  const { data, error } = await getLeaderboard(50);
  return (
    <>
      <PageHeader title="Top spenders" sub="Ranked by Robux spent on completed orders. Customers can ask staff to be hidden from this list." />
      {error && (
        <div className="mb-6">
          <Notice tone="neutral">{error}</Notice>
        </div>
      )}
      <Podium rows={data} />
      <div className={data.length > 3 ? "mt-6" : ""}>
        <LeaderboardTable rows={data} start={data.length > 3 ? 3 : data.length ? 99 : 0} />
      </div>
    </>
  );
}
