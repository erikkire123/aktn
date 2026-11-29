"use client";
import { Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { groupProducts, type ProductGroup } from "@/lib/catalogue";
import { cn } from "@/lib/format";
import type { Category, Product } from "@/lib/types";
import { EmptyState } from "../ui/primitives";
import { ProductCard } from "./product-card";
import { ProductDialog } from "./product-dialog";
import { YenCalculator } from "./yen-calculator";

type Sort = "featured" | "price-asc" | "price-desc" | "name";

interface Section {
  id: string;
  title: string;
  sub?: string;
  groups: ProductGroup[];
}

const isCrate = (c: Category) => c.slug.endsWith("-crates") || /crate/i.test(c.name);

function sortGroups(list: ProductGroup[], sort: Sort) {
  return [...list].sort((a, b) => {
    if (sort === "price-asc") return a.minPrice - b.minPrice;
    if (sort === "price-desc") return b.minPrice - a.minPrice;
    if (sort === "name") return a.name.localeCompare(b.name);
    return Number(b.available) - Number(a.available) || a.category.sort_order - b.category.sort_order || a.tiers[0].sort_order - b.tiers[0].sort_order;
  });
}

export function Marketplace({ categories, products }: { categories: Category[]; products: Product[] }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("featured");
  const [open, setOpen] = useState<ProductGroup | null>(null);
  const [active, setActive] = useState<string>("yen");

  const yenCat = categories.find((c) => c.slug === "yen");
  const yenProducts = useMemo(() => (yenCat ? products.filter((p) => p.category_id === yenCat.id) : []), [products, yenCat]);
  const others = useMemo(() => groupProducts(products.filter((p) => p.category_id !== yenCat?.id), categories), [products, categories, yenCat]);

  const sections = useMemo<Section[]>(() => {
    const crates = others.filter((g) => isCrate(g.category));
    const rest = categories.filter((c) => c.id !== yenCat?.id && !isCrate(c));
    const list: Section[] = [];
    if (crates.length) list.push({ id: "crates", title: "Crates", sub: "Pick a crate, then choose a bundle size — bigger bundles cost less per crate.", groups: sortGroups(crates, sort) });
    for (const c of rest) {
      const g = others.filter((x) => x.category.id === c.id);
      if (g.length) list.push({ id: c.slug, title: c.name, sub: c.description || undefined, groups: sortGroups(g, sort) });
    }
    return list;
  }, [others, categories, yenCat, sort]);

  const tabs = [...(yenProducts.length ? [{ id: "yen", label: "Yen" }] : []), ...sections.map((s) => ({ id: s.id, label: s.title }))];

  const term = q.trim().toLowerCase();
  const results = term
    ? sortGroups(
        others.filter((g) => [g.name, g.category.name, g.description, ...g.tiers.map((t) => t.name)].some((s) => s.toLowerCase().includes(term))),
        sort,
      )
    : [];
  const yenMatch = term && "yen ¥".includes(term);

  // Highlight the tab for the section in view.
  const observed = useRef<IntersectionObserver | null>(null);
  useEffect(() => {
    if (term) return;
    observed.current?.disconnect();
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (vis) setActive(vis.target.id.replace("section-", ""));
      },
      { rootMargin: "-140px 0px -55% 0px" },
    );
    document.querySelectorAll("[data-shop-section]").forEach((el) => io.observe(el));
    observed.current = io;
    return () => io.disconnect();
  }, [term, sections.length]);

  const jump = (id: string) => {
    setQ("");
    setActive(id);
    requestAnimationFrame(() => document.getElementById(`section-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const controls = (
    <>
      <div className="relative flex-1 sm:max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/30" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search items" className="field !rounded-xl !py-2 pl-9 pr-8" aria-label="Search products" />
        {q && (
          <button onClick={() => setQ("")} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-white/40 hover:text-paper" aria-label="Clear search">
            <X className="size-3.5" />
          </button>
        )}
      </div>
      <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field !w-auto !rounded-xl !py-2 text-[13px]" aria-label="Sort products">
        <option value="featured">Sort: default</option>
        <option value="price-asc">Price ↑</option>
        <option value="price-desc">Price ↓</option>
        <option value="name">Name</option>
      </select>
    </>
  );

  return (
    <>
      {/* Search + sort: inline on desktop, above the sticky tabs on phones */}
      <div className="mb-2 flex gap-2 sm:hidden">{controls}</div>
      <div className="sticky top-[68px] z-30 -mx-4 mb-8 px-4 py-2 sm:-mx-5 sm:px-5">
        <div className="glass-strong flex items-center gap-2 rounded-2xl p-1.5 sm:p-2">
          <nav className="flex flex-1 gap-1 overflow-x-auto [scrollbar-width:none]" aria-label="Shop sections">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => jump(t.id)}
                className={cn(
                  "shrink-0 rounded-xl px-3.5 py-2 text-[13.5px] font-medium transition-colors",
                  !term && active === t.id ? "bg-white/[0.1] text-paper" : "text-silver-dim hover:text-paper",
                )}
              >
                {t.label}
              </button>
            ))}
          </nav>
          <div className="hidden flex-1 justify-end gap-2 sm:flex">{controls}</div>
        </div>
      </div>

      {term ? (
        <div className="min-h-[40vh]">
          {yenMatch && yenProducts.length > 0 && (
            <div className="mb-8">
              <YenCalculator presets={yenProducts} />
            </div>
          )}
          {results.length ? (
            <Grid groups={results} onOpen={setOpen} />
          ) : (
            !yenMatch && <EmptyState icon={<Search className="size-6" />} title={`Nothing matches “${q.trim()}”`} body="Try a crate or item name, or browse the sections." />
          )}
        </div>
      ) : (
        <div className="space-y-16">
          {yenProducts.length > 0 && (
            <section id="section-yen" data-shop-section className="scroll-mt-40">
              <YenCalculator presets={yenProducts} />
            </section>
          )}
          {sections.map((s) => (
            <section key={s.id} id={`section-${s.id}`} data-shop-section className="scroll-mt-40">
              <div className="mb-5">
                <h2 className="display text-[24px] font-semibold sm:text-[28px]">{s.title}</h2>
                {s.sub && <p className="mt-1 text-[14px] text-silver-dim">{s.sub}</p>}
              </div>
              <Grid groups={s.groups} onOpen={setOpen} />
            </section>
          ))}
          {!yenProducts.length && !sections.length && <EmptyState title="No products listed yet" body="Products added in the dashboard appear here automatically." />}
        </div>
      )}
      <ProductDialog group={open} onClose={() => setOpen(null)} />
    </>
  );
}

function Grid({ groups, onOpen }: { groups: ProductGroup[]; onOpen: (g: ProductGroup) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {groups.map((g) => (
        <ProductCard key={g.key} group={g} onOpen={() => onOpen(g)} />
      ))}
    </div>
  );
}

/** Small grid of featured (non-Yen) products for the homepage. */
export function FeaturedGrid({ categories, products }: { categories: Category[]; products: Product[] }) {
  const [open, setOpen] = useState<ProductGroup | null>(null);
  const yen = categories.find((c) => c.slug === "yen");
  const groups = useMemo(() => groupProducts(products.filter((p) => p.category_id !== yen?.id), categories).filter((g) => g.featured).slice(0, 4), [products, categories, yen]);
  if (!groups.length) return null;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {groups.map((g) => (
          <ProductCard key={g.key} group={g} onOpen={() => setOpen(g)} hideFeatured />
        ))}
      </div>
      <ProductDialog group={open} onClose={() => setOpen(null)} />
    </>
  );
}
