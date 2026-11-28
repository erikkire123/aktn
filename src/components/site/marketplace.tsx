"use client";
import { AnimatePresence } from "framer-motion";
import { Search, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { groupProducts, type ProductGroup } from "@/lib/catalogue";
import { cn } from "@/lib/format";
import type { Category, Product } from "@/lib/types";
import { EmptyState } from "../ui/primitives";
import { ProductCard } from "./product-card";
import { ProductDialog } from "./product-dialog";

type Sort = "featured" | "price-asc" | "price-desc" | "name";

export function Marketplace({ categories, products }: { categories: Category[]; products: Product[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const [cat, setCat] = useState<string>(params.get("category") ?? "all");
  const [q, setQ] = useState(params.get("q") ?? "");
  const [sort, setSort] = useState<Sort>("featured");
  const [inStock, setInStock] = useState(false);
  const [open, setOpen] = useState<ProductGroup | null>(null);

  const groups = useMemo(() => groupProducts(products, categories), [products, categories]);
  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    groups.forEach((g) => (m[g.category.slug] = (m[g.category.slug] ?? 0) + 1));
    return m;
  }, [groups]);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    let list = groups.filter(
      (g) =>
        (cat === "all" || g.category.slug === cat) &&
        (!inStock || g.available) &&
        (!term || [g.name, g.category.name, g.description, ...g.tiers.map((t) => t.name)].some((s) => s.toLowerCase().includes(term))),
    );
    list = [...list].sort((a, b) => {
      if (sort === "price-asc") return a.minPrice - b.minPrice;
      if (sort === "price-desc") return b.minPrice - a.minPrice;
      if (sort === "name") return a.name.localeCompare(b.name);
      return Number(b.featured) - Number(a.featured) || Number(b.available) - Number(a.available);
    });
    return list;
  }, [groups, cat, q, sort, inStock]);

  const selectCat = (slug: string) => {
    setCat(slug);
    const sp = new URLSearchParams(params.toString());
    if (slug === "all") sp.delete("category");
    else sp.set("category", slug);
    router.replace(`/marketplace${sp.size ? `?${sp}` : ""}`, { scroll: false });
  };

  return (
    <>
      <div className="sticky top-[72px] z-30 -mx-4 mb-6 px-4 py-3 sm:static sm:mx-0 sm:px-0 sm:py-0">
        <div className="glass-strong flex flex-col gap-3 rounded-2xl p-3 sm:glass sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/30" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Yen, crates, items…" className="field !rounded-full pl-9 pr-9" aria-label="Search products" />
            {q && (
              <button onClick={() => setQ("")} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-white/40 hover:text-paper" aria-label="Clear search">
                <X className="size-3.5" />
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field !w-auto !rounded-full" aria-label="Sort products">
              <option value="featured">Featured first</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="name">Name</option>
            </select>
            <label className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-white/[0.08] px-3.5 text-[13px] text-silver hover:border-white/15">
              <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} className="accent-[#e5162b]" />
              In stock
            </label>
          </div>
        </div>
        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]" role="tablist" aria-label="Categories">
          <Chip active={cat === "all"} onClick={() => selectCat("all")} label="All" count={groups.length} />
          {categories.map((c) => (
            <Chip key={c.id} active={cat === c.slug} onClick={() => selectCat(c.slug)} label={c.name} count={counts[c.slug] ?? 0} />
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<Search className="size-6" />}
          title={groups.length === 0 ? "No products listed yet" : "No products match"}
          body={groups.length === 0 ? "Products added in the dashboard appear here automatically." : "Try a different search, category or turn off “In stock”."}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {visible.map((g) => (
              <ProductCard key={g.key} group={g} onOpen={() => setOpen(g)} />
            ))}
          </AnimatePresence>
        </div>
      )}
      <ProductDialog group={open} onClose={() => setOpen(null)} />
    </>
  );
}

function Chip({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count: number }) {
  return (
    <button
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors",
        active ? "border-white/15 bg-white/[0.1] text-paper" : "border-white/[0.06] text-silver-dim hover:border-white/12 hover:text-silver",
      )}
    >
      {label}
      <span className={cn("tabular ml-1.5 text-[11px]", active ? "text-silver" : "text-white/30")}>{count}</span>
    </button>
  );
}

/** Small grid of featured products for the homepage. */
export function FeaturedGrid({ categories, products }: { categories: Category[]; products: Product[] }) {
  const [open, setOpen] = useState<ProductGroup | null>(null);
  const groups = useMemo(() => groupProducts(products, categories).filter((g) => g.featured).slice(0, 4), [products, categories]);
  if (!groups.length) return <EmptyState title="No featured products yet" body="Mark products as featured in the dashboard to show them here." />;
  return (
    <>
      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {groups.map((g) => (
          <ProductCard key={g.key} group={g} onOpen={() => setOpen(g)} hideFeatured />
        ))}
      </div>
      <ProductDialog group={open} onClose={() => setOpen(null)} />
    </>
  );
}
