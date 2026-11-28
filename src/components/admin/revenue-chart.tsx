"use client";
import { useEffect, useState, useTransition } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getRevenueSeries } from "@/app/admin/_actions/overview";
import { compactYen, fmt } from "@/lib/format";
import { Segmented } from "../ui/segmented";
import { Panel } from "./ui";

type Range = "7d" | "30d" | "90d" | "12m" | "all";
type Point = { key: string; revenue: number; orders: number; yen: number };

const RANGES: { value: Range; label: string }[] = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
  { value: "12m", label: "12M" },
  { value: "all", label: "All" },
];

const label = (key: string) => {
  const monthly = key.length === 7;
  const d = new Date(monthly ? `${key}-01T00:00:00Z` : `${key}T00:00:00Z`);
  return d.toLocaleDateString("en-GB", monthly ? { month: "short", year: "2-digit", timeZone: "UTC" } : { day: "numeric", month: "short", timeZone: "UTC" });
};

export function RevenueChart({ initial }: { initial: Point[] }) {
  const [range, setRange] = useState<Range>("30d");
  const [data, setData] = useState<Point[]>(initial);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<"chart" | "table">("chart");
  const [pending, start] = useTransition();
  const [first, setFirst] = useState(true);

  useEffect(() => {
    if (first) {
      setFirst(false);
      return;
    }
    start(async () => {
      const r = await getRevenueSeries(range);
      if (r.ok && r.data) {
        setData(r.data);
        setError(null);
      } else setError(r.ok ? null : r.error);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range]);

  const total = data.reduce((s, p) => s + p.revenue, 0);
  const orders = data.reduce((s, p) => s + p.orders, 0);

  return (
    <Panel
      title={
        <span>
          Revenue <span className="tabular ml-2 font-normal text-silver-dim">{fmt(total)} R$ · {fmt(orders)} completed</span>
        </span>
      }
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Segmented size="sm" value={view} onChange={setView} options={[{ value: "chart", label: "Chart" }, { value: "table", label: "Table" }]} />
          <Segmented size="sm" value={range} onChange={setRange} options={RANGES} />
        </div>
      }
    >
      <div className={pending ? "opacity-50 transition-opacity" : "transition-opacity"}>
        {error ? (
          <p className="py-16 text-center text-[13px] text-red-300">{error}</p>
        ) : view === "chart" ? (
          <div className="h-64" role="img" aria-label={`Revenue bar chart, ${fmt(total)} Robux in range`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 8, right: 4, left: -8, bottom: 0 }} barCategoryGap={data.length > 40 ? 1 : "18%"}>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="key" tickFormatter={label} tick={{ fill: "#80838e", fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={24} />
                <YAxis tick={{ fill: "#80838e", fontSize: 11 }} axisLine={false} tickLine={false} width={48} tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : String(v))} />
                <Tooltip
                  cursor={{ fill: "rgba(255,255,255,0.04)" }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload as Point;
                    return (
                      <div className="glass-strong rounded-xl px-3 py-2 text-[12px]">
                        <p className="mb-1 font-medium text-paper">{label(p.key)}</p>
                        <p className="tabular text-silver">{fmt(p.revenue)} R$</p>
                        <p className="tabular text-silver-dim">
                          {p.orders} order{p.orders === 1 ? "" : "s"} · {compactYen(p.yen)}
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="revenue" fill="#e5162b" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="max-h-64 overflow-y-auto">
            <table className="tabular w-full text-[13px]">
              <thead className="sticky top-0 bg-[#0e0607] text-left text-[12px] text-silver-dim">
                <tr>
                  <th className="py-1.5 font-medium">Period</th>
                  <th className="py-1.5 text-right font-medium">Orders</th>
                  <th className="py-1.5 text-right font-medium">Yen</th>
                  <th className="py-1.5 text-right font-medium">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {[...data].reverse().map((p) => (
                  <tr key={p.key}>
                    <td className="py-1.5 text-silver">{label(p.key)}</td>
                    <td className="py-1.5 text-right">{p.orders}</td>
                    <td className="py-1.5 text-right text-silver">{compactYen(p.yen)}</td>
                    <td className="py-1.5 text-right">{fmt(p.revenue)} R$</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Panel>
  );
}
