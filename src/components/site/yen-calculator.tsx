"use client";
import { Check, Copy, ExternalLink, JapaneseYen, Minus, Plus, ShoppingBag } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { isBuyable } from "@/lib/catalogue";
import { DISCORD } from "@/lib/config";
import { cn, fmt, robux } from "@/lib/format";
import type { Product } from "@/lib/types";
import { Button } from "../ui/button";
import { Segmented } from "../ui/segmented";
import { useMe } from "./me";
import { buildTicketMessage, copyOrder, itemLabel, MAX_YEN, PriceBreakdown, toSlipItem, useOrderSlip } from "./order-slip";

const short = (n: number) => (n >= 1_000_000 ? `${+(n / 1_000_000).toFixed(2)}m` : n >= 1_000 ? `${+(n / 1_000).toFixed(2)}k` : String(n));

/**
 * Yen: set amounts only (from the dashboard), with a quantity, up to 5m Yen per order.
 * Custom amounts are arranged in a Discord ticket.
 */
export function YenCalculator({ presets: products }: { presets: Product[] }) {
  const presets = useMemo(() => products.filter((p) => p.yen_amount > 0 && p.yen_amount <= MAX_YEN).sort((a, b) => a.yen_amount - b.yen_amount), [products]);
  const slip = useOrderSlip();
  const me = useMe();
  const [id, setId] = useState<string>(() => (presets.find((p) => p.yen_amount === 100_000 && isBuyable(p.stock_status)) ?? presets.find((p) => isBuyable(p.stock_status)) ?? presets[0])?.id ?? "");
  const [qty, setQty] = useState(1);
  const [copied, setCopied] = useState(false);

  const p = presets.find((x) => x.id === id) ?? presets[0];
  const maxQty = p ? Math.max(1, Math.floor(MAX_YEN / p.yen_amount)) : 1;
  useEffect(() => setQty((q) => Math.min(q, maxQty)), [maxQty]);
  useEffect(() => setCopied(false), [id, qty, slip.method]);
  if (!p) return null;

  const buyable = isBuyable(p.stock_status);
  const item = toSlipItem(p, "Yen", qty);
  const total = p.yen_amount * qty;

  return (
    <section className="glass relative overflow-hidden rounded-3xl" aria-label="Buy Yen">
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-crimson/15 blur-[90px]" />
      <div className="relative grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.3fr_1fr] lg:gap-10">
        <div>
          <h2 className="flex items-center gap-2 text-[15px] font-semibold">
            <JapaneseYen className="size-4 text-crimson" /> Yen
          </h2>
          <p className="tabular display mt-4 text-[52px] font-semibold leading-none tracking-[-0.04em] sm:text-[64px]">
            {short(total)}
            <span className="ml-2 text-[0.5em] text-silver-dim">Yen</span>
          </p>

          <p className="mb-2 mt-7 text-[13px] font-medium text-silver">Amount</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {presets.map((x) => {
              const active = x.id === p.id;
              const ok = isBuyable(x.stock_status);
              return (
                <button
                  key={x.id}
                  type="button"
                  disabled={!ok}
                  onClick={() => {
                    setId(x.id);
                    setQty(1);
                  }}
                  aria-pressed={active}
                  className={cn(
                    "rounded-xl border px-2.5 py-2.5 text-left transition-[border-color,background] duration-200",
                    active ? "border-crimson/60 bg-crimson/[0.09] shadow-[0_0_0_3px_rgb(229_22_43/0.1)]" : "border-white/[0.08] bg-white/[0.02] hover:border-white/15",
                    "disabled:opacity-35",
                  )}
                >
                  <span className="tabular block text-[14px] font-semibold">{short(x.yen_amount)}</span>
                  <span className="tabular block text-[11.5px] text-silver-dim">{ok ? robux(x.price) : "Sold out"}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded-full border border-white/[0.08] bg-white/[0.03]">
              <button type="button" className="p-2.5 text-silver hover:text-paper disabled:opacity-30" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Fewer">
                <Minus className="size-4" />
              </button>
              <span className="tabular w-8 text-center text-sm font-medium" aria-live="polite">
                {qty}
              </span>
              <button type="button" className="p-2.5 text-silver hover:text-paper disabled:opacity-30" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={qty >= maxQty} aria-label="More">
                <Plus className="size-4" />
              </button>
            </div>
            <span className="text-[12.5px] text-silver-dim">
              {qty >= maxQty ? `Max ${short(MAX_YEN)} Yen per order` : `× ${short(p.yen_amount)}`}
            </span>
          </div>
          <p className="mt-5 text-[12.5px] text-silver-dim">
            Need a different amount?{" "}
            <a href={DISCORD.primary} target="_blank" rel="noopener noreferrer" className="text-paper underline decoration-white/25 underline-offset-4 hover:decoration-white">
              Ask in a Discord ticket
            </a>
            .
          </p>
        </div>

        <div className="flex flex-col rounded-2xl border border-white/[0.07] bg-black/25 p-5">
          <Segmented
            className="self-start"
            size="sm"
            value={slip.method}
            onChange={slip.setMethod}
            options={[
              { value: "gamepass", label: "Gamepass" },
              { value: "plus", label: "Plus −30%" },
            ]}
          />
          <div className="mt-5">
            <PriceBreakdown subtotal={p.price * qty} method={slip.method} />
          </div>
          <div className="mt-auto grid gap-2 pt-6">
            <Button
              disabled={!buyable}
              onClick={() => {
                if (!slip.add(item)) return;
                toast.success("Added to your order", { description: itemLabel(item, qty), action: { label: "View", onClick: () => slip.setOpen(true) } });
              }}
            >
              <ShoppingBag className="size-4" /> Add to order
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                disabled={!buyable}
                onClick={async () => {
                  if (await copyOrder(buildTicketMessage([item], slip.method, me))) setCopied(true);
                }}
              >
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Copied" : "Copy"}
              </Button>
              {p.gamepass_url ? (
                <a href={p.gamepass_url} target="_blank" rel="noopener noreferrer" className="glass inline-flex h-10 items-center justify-center gap-1.5 rounded-full text-sm font-medium text-paper transition hover:bg-white/[0.08]">
                  Gamepass <ExternalLink className="size-3.5" />
                </a>
              ) : (
                <a href={DISCORD.primary} target="_blank" rel="noopener noreferrer" className="glass inline-flex h-10 items-center justify-center rounded-full text-sm font-medium text-paper transition hover:bg-white/[0.08]">
                  Discord
                </a>
              )}
            </div>
            {p.gamepass_url && <p className="text-[11px] leading-relaxed text-silver-dim">Only buy the gamepass after staff confirm your order in the ticket.</p>}
            <p className="tabular text-[11px] text-white/30">{fmt(total)} Yen</p>
          </div>
        </div>
      </div>
    </section>
  );
}
