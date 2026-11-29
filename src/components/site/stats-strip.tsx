import type { PublicStats } from "@/lib/types";
import { compactYen, fmt } from "@/lib/format";

export function StatsStrip({ stats }: { stats: PublicStats | null }) {
  const items = [
    { label: "Customers", value: stats ? fmt(stats.total_customers) : "—" },
    { label: "Completed orders", value: stats ? fmt(stats.completed_orders) : "—" },
    { label: "Yen sold", value: stats ? compactYen(stats.total_yen) : "—" },
  ];
  return (
    <section aria-label="Store statistics" className="mx-auto grid max-w-3xl grid-cols-3 gap-px overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.06] sm:grid-cols-3">
      {items.map((i) => (
        <div key={i.label} className="bg-[#0b0506]/95 px-3 py-5 text-center sm:px-5 backdrop-blur-xl">
          <p className="tabular display text-[21px] font-semibold leading-none text-paper sm:text-[26px]">{i.value}</p>
          <p className="mt-2 text-[12px] text-silver-dim">{i.label}</p>
        </div>
      ))}
    </section>
  );
}
