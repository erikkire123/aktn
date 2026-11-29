import { ProductsManager } from "@/components/admin/products-manager";
import { PageTitle } from "@/components/admin/ui";
import { requirePage } from "@/lib/auth";
import { listCatalogue } from "@/lib/data/admin";

export default async function ProductsPage() {
  await requirePage("products.manage");
  const { categories, products } = await listCatalogue();
  return (
    <>
      <PageTitle title="Products" sub="Prices are Gamepass prices and already include Roblox's 30% fee. Plus prices (−30%) are calculated automatically." />
      <ProductsManager categories={categories} products={products} />
    </>
  );
}
