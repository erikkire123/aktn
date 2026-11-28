import { Suspense } from "react";
import { Marketplace } from "@/components/site/marketplace";
import { Notice, PageHeader } from "@/components/site/page-header";
import { Skeleton } from "@/components/ui/primitives";
import { getCatalogue } from "@/lib/data/public";

export const revalidate = 60;
export const metadata = { title: "Marketplace" };

export default async function MarketplacePage() {
  const { categories, products, error } = await getCatalogue();
  return (
    <>
      <PageHeader title="Marketplace" sub="Prices are in Robux via Gamepass and already include Roblox's 30% fee. Paying with Roblox Premium takes 30% off." />
      {error && (
        <div className="mb-6">
          <Notice tone="neutral">{error} Please check back shortly or ask in our Discord.</Notice>
        </div>
      )}
      <Suspense fallback={<GridSkeleton />}>
        <Marketplace categories={categories} products={products} />
      </Suspense>
    </>
  );
}

function GridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <Skeleton key={i} className="h-64 !rounded-2xl" />
      ))}
    </div>
  );
}
