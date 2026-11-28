import type { PublicStats } from "@/lib/types";
import { compact, compactYen, fmt } from "@/lib/format";

export function StatsStrip({ stats }: { stats: PublicStats | null }) {
  const items = [
    { label: "Customers", value: stats ? fmt(stats.total_customers) : "—" },
    { label: "Completed orders", value: stats ? fmt(stats.completed_orders) : "—" },
    { label: "Yen sold", value: stats ? compactYen(stats.total_yen) : "—" },
    { label: "Robux generated", value: stats ? `${compact(stats.total_robux)} R$` : "—" },
  ];
  return (
    <section aria-label="Store statistics" className="mx-auto grid max-w-4xl grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.06] sm:grid-cols-4">
      {items.map((i) => (
        <div key={i.label} className="bg-[#0b0506]/95 px-5 py-5 text-center backdrop-blur-xl">
          <p className="tabular display text-[26px] font-semibold leading-none text-paper">{i.value}</p>
          <p className="mt-2 text-[12px] text-silver-dim">{i.label}</p>
        </div>
      ))}
    </section>
  );
}
