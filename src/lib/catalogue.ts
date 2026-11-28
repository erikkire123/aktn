import type { Category, Product, StockStatus } from "./types";

export interface ProductGroup {
  key: string;
  name: string;
  category: Category;
  tiers: Product[]; // sorted by bundle size / sort_order
  featured: boolean;
  minPrice: number;
  description: string;
  image: string | null;
  available: boolean;
}

export const isBuyable = (s: StockStatus) => s === "in_stock" || s === "low_stock";

/** Products sharing a group_name inside one category become one card with tiers. */
export function groupProducts(products: Product[], categories: Category[]): ProductGroup[] {
  const cats = new Map(categories.map((c) => [c.id, c]));
  const map = new Map<string, ProductGroup>();
  for (const p of products) {
    const category = cats.get(p.category_id);
    if (!category) continue;
    const key = p.group_name ? `${p.category_id}:${p.group_name.toLowerCase()}` : p.id;
    const g = map.get(key);
    if (g) g.tiers.push(p);
    else
      map.set(key, {
        key,
        name: p.group_name ?? p.name,
        category,
        tiers: [p],
        featured: false,
        minPrice: 0,
        description: p.description,
        image: null,
        available: false,
      });
  }
  for (const g of map.values()) {
    g.tiers.sort((a, b) => a.sort_order - b.sort_order || a.price - b.price);
    g.featured = g.tiers.some((t) => t.featured);
    g.minPrice = Math.min(...g.tiers.map((t) => t.price));
    g.image = g.tiers.find((t) => t.image_url)?.image_url ?? null;
    g.available = g.tiers.some((t) => isBuyable(t.stock_status));
    g.description = g.tiers[0].description;
  }
  return [...map.values()].sort((a, b) => a.category.sort_order - b.category.sort_order || a.tiers[0].sort_order - b.tiers[0].sort_order);
}

export function tierLabel(p: Product, grouped: boolean) {
  if (!grouped) return p.name;
  if (p.bundle_size > 1 || (p.group_name && p.yen_amount === 0)) return `×${p.bundle_size.toLocaleString("en-US")}`;
  return p.name;
}

/** Robux per single unit — used to show bulk value. */
export const unitPrice = (p: Product) => p.price / Math.max(1, p.bundle_size);

export const STOCK_LABEL: Record<StockStatus, { label: string; tone: "green" | "amber" | "red" | "muted" }> = {
  in_stock: { label: "In stock", tone: "green" },
  low_stock: { label: "Low stock", tone: "amber" },
  out_of_stock: { label: "Out of stock", tone: "red" },
  unavailable: { label: "Unavailable", tone: "muted" },
};
