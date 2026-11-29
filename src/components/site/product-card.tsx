"use client";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { STOCK_LABEL, tierLabel, type ProductGroup } from "@/lib/catalogue";
import { cn, robux } from "@/lib/format";
import { premiumPrice } from "@/lib/pricing";
import { Badge } from "../ui/primitives";
import { ProductVisual } from "./product-visual";

export function ProductCard({ group, onOpen, hideFeatured }: { group: ProductGroup; onOpen: () => void; hideFeatured?: boolean }) {
  const multi = group.tiers.length > 1;
  const status = group.available ? (group.tiers.some((t) => t.stock_status === "low_stock") ? "low_stock" : "in_stock") : group.tiers[0].stock_status;
  const stock = STOCK_LABEL[status];
  return (
    <motion.button
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onOpen}
      className={cn(
        "group glass relative flex flex-col overflow-hidden rounded-2xl text-left transition-[border-color,transform,box-shadow] duration-500 ease-[var(--ease-apple)]",
        "hover:-translate-y-0.5 hover:border-white/[0.14] hover:shadow-[0_24px_60px_-30px_rgb(229_22_43/0.45)]",
        !group.available && "opacity-60",
      )}
    >
      <div className="relative aspect-[16/9] overflow-hidden border-b border-white/[0.05] sm:aspect-[16/7]">
        <ProductVisual slug={group.category.slug} image={group.image} name={group.name} className="transition-transform duration-700 ease-[var(--ease-apple)] group-hover:scale-[1.03]" />
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {status !== "in_stock" && (
            <Badge tone={stock.tone} className="backdrop-blur-md">
              {stock.label}
            </Badge>
          )}
          {group.featured && !hideFeatured && (
            <Badge tone="red" className="backdrop-blur-md">
              <Sparkles className="size-3" /> Featured
            </Badge>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <p className="text-[12px] text-silver-dim">{group.category.name}</p>
        <h3 className="mt-0.5 text-[15px] font-semibold text-paper">{group.name}</h3>
        {multi && <p className="mt-1 text-[11.5px] text-silver-dim sm:hidden">{group.tiers.length} bundle sizes</p>}
        {multi && (
          <div className="mt-2.5 hidden flex-wrap gap-1 sm:flex">
            {group.tiers.map((t) => (
              <span key={t.id} className="tabular rounded-md border border-white/[0.06] bg-white/[0.025] px-1.5 py-0.5 text-[11px] text-silver">
                {tierLabel(t, true)}
              </span>
            ))}
          </div>
        )}
        <div className="mt-auto flex items-end justify-between gap-2 pt-3 sm:pt-4">
          <div>
            <p className="tabular text-lg font-semibold leading-none text-paper">
              {multi && <span className="mr-1 text-[12px] font-normal text-silver-dim">from</span>}
              {robux(group.minPrice)}
            </p>
            <p className="tabular mt-1 text-[11px] text-silver-dim">{robux(premiumPrice(group.minPrice))} with Premium</p>
          </div>
          <span className="hidden rounded-full border border-white/10 px-3 py-1 text-[12px] font-medium text-silver transition-colors group-hover:border-crimson/50 group-hover:bg-crimson group-hover:text-white sm:inline">
            {group.available ? "Buy" : "View"}
          </span>
        </div>
      </div>
    </motion.button>
  );
}
