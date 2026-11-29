import { Marketplace } from "@/components/site/marketplace";
import { Notice, PageHeader } from "@/components/site/page-header";
import { getCatalogue } from "@/lib/data/public";

export const revalidate = 60;
export const metadata = { title: "Shop" };

export default async function MarketplacePage() {
  const { categories, products, error } = await getCatalogue();
  return (
    <>
      <PageHeader title="Shop" sub="Prices are in Robux via Gamepass and include Roblox's 30% fee. Paying with Roblox Premium takes 30% off." />
      {error && (
        <div className="mb-6">
          <Notice tone="neutral">{error} Please check back shortly or ask in our Discord.</Notice>
        </div>
      )}
      <Marketplace categories={categories} products={products} />
    </>
  );
}
