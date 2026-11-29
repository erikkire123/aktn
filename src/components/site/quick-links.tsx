import { ArrowUpRight, Box, Gem, JapaneseYen } from "lucide-react";
import Link from "next/link";
import { robux } from "@/lib/format";
import type { Category, Product } from "@/lib/types";

/** Three big shortcuts into the shop — the fastest way to what people came for. */
export function QuickLinks({ categories, products }: { categories: Category[]; products: Product[] }) {
  const min = (pred: (c: Category) => boolean) => {
    const ids = new Set(categories.filter(pred).map((c) => c.id));
    const prices = products.filter((p) => ids.has(p.category_id)).map((p) => p.price);
    return prices.length ? Math.min(...prices) : null;
  };
  const tiles = [
    { href: "/marketplace#section-yen", icon: JapaneseYen, title: "Yen", sub: "Pick an amount or type your own", from: min((c) => c.slug === "yen") },
    { href: "/marketplace#section-crates", icon: Box, title: "Crates", sub: "Fall, Release, Series 1 & 2", from: min((c) => c.slug.endsWith("-crates")) },
    { href: "/marketplace#section-exclusive-items", icon: Gem, title: "Exclusive items", sub: "Auras, outfits & rare cosmetics", from: min((c) => c.slug === "exclusive-items") },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {tiles.map((t) => (
        <Link
          key={t.title}
          href={t.href}
          className="group glass relative flex items-center gap-4 overflow-hidden rounded-2xl p-4 transition-[border-color,transform] duration-500 ease-[var(--ease-apple)] hover:-translate-y-0.5 hover:border-white/15 sm:flex-col sm:items-start sm:p-5"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-b from-oxblood-700 to-oxblood-900 text-paper transition-colors group-hover:border-crimson/50 group-hover:text-crimson-bright">
            <t.icon className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[16px] font-semibold">{t.title}</span>
            <span className="block text-[13px] text-silver-dim">{t.sub}</span>
            {t.from !== null && <span className="tabular mt-1 block text-[12.5px] text-silver sm:mt-3">From {robux(t.from)}</span>}
          </span>
          <ArrowUpRight className="size-5 shrink-0 text-silver-dim transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-paper sm:absolute sm:right-5 sm:top-5" />
        </Link>
      ))}
    </div>
  );
}
