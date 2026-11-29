"use client";
import { ExternalLink, JapaneseYen, ShoppingBag } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { isBuyable } from "@/lib/catalogue";
import { cn, compactYen, fmt, robux } from "@/lib/format";
import { applyDiscount, PREMIUM_DISCOUNT } from "@/lib/pricing";
import type { PaymentMethod, Product } from "@/lib/types";
import { parseYen, sliderToYen, snapYen, YEN_MAX, YEN_MIN, yenPrice, yenToSlider } from "@/lib/yen";
import { Button } from "../ui/button";
import { Segmented } from "../ui/segmented";
import { buildTicketMessage, copyAndOpenDiscord, useOrderSlip, type SlipItem } from "./order-slip";

/**
 * Yen: pick a set amount, drag the slider, or type any amount ("150k", "1.5m").
 * Set amounts are the Yen products from the dashboard; custom amounts are priced
 * on a sliding scale between them (see lib/yen.ts).
 */
export function YenCalculator({ presets: products, compact }: { presets: Product[]; compact?: boolean }) {
  const presets = useMemo(
    () =>
      products
        .filter((p) => p.yen_amount > 0)
        .sort((a, b) => a.yen_amount - b.yen_amount)
        .map((p) => ({ product: p, amount: p.yen_amount, price: p.price, buyable: isBuyable(p.stock_status) })),
    [products],
  );
  const scale = useMemo(() => presets.map((p) => ({ amount: p.amount, price: p.price })), [presets]);
  const firstBuyable = presets.find((p) => p.buyable);
  const [amount, setAmount] = useState<number>(presets.find((p) => p.amount === 100_000)?.amount ?? firstBuyable?.amount ?? 100_000);
  const [text, setText] = useState<string | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("gamepass");
  const slip = useOrderSlip();

  const preset = presets.find((p) => p.amount === amount);
  const price = yenPrice(amount, scale);
  const calc = applyDiscount(price, method === "premium" ? PREMIUM_DISCOUNT : 0);
  const anyBuyable = presets.some((p) => p.buyable);
  const available = preset ? preset.buyable : anyBuyable;

  if (!presets.length) return null;

  const item: SlipItem = preset
    ? { productId: preset.product.id, name: preset.product.name, category: "Yen", price: preset.price, quantity: 1, yen: amount, gamepass: preset.product.gamepass_url }
    : { productId: `yen-custom-${amount}`, name: `${compactYen(amount)} (custom)`, category: "Yen", price, quantity: 1, yen: amount };

  const commitText = () => {
    if (text === null) return;
    const n = parseYen(text);
    if (n === null) toast.error("Type an amount like 150k, 1.5m or 250000");
    else {
      const s = snapYen(n);
      if (s !== n) toast(`Rounded to ${fmt(s)} ¥`, { description: `Amounts go in steps of 1,000 between ${compactYen(YEN_MIN)} and ${compactYen(YEN_MAX)}.` });
      setAmount(s);
    }
    setText(null);
  };

  return (
    <section className={cn("glass relative overflow-hidden rounded-3xl", !compact && "border-white/[0.09]")} aria-label="Yen calculator">
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-crimson/15 blur-[90px]" />
      <div className="relative grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.25fr_1fr] lg:gap-10">
        <div>
          <div className="flex items-center gap-2 text-[13px] text-silver-dim">
            <JapaneseYen className="size-4 text-crimson" /> Buy Yen
          </div>

          <label htmlFor="yen-amount" className="sr-only">
            Yen amount
          </label>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="tabular display relative inline-grid max-w-full text-[44px] font-semibold leading-none tracking-[-0.04em] sm:text-[56px]">
              <span aria-hidden className="invisible col-start-1 row-start-1 whitespace-pre px-1">
                {(text ?? fmt(amount)) || "0"}
              </span>
              <input
                id="yen-amount"
                size={1}
                inputMode="decimal"
                value={text ?? fmt(amount)}
                onFocus={(e) => {
                  setText(fmt(amount));
                  requestAnimationFrame(() => e.target.select());
                }}
                onChange={(e) => setText(e.target.value)}
                onBlur={commitText}
                onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
                className="col-start-1 row-start-1 w-full min-w-0 rounded-lg bg-transparent px-1 text-paper outline-none transition-colors focus:bg-white/[0.05]"
              />
            </span>
            <span className="display text-[28px] font-semibold text-silver-dim sm:text-[34px]">¥</span>
          </div>
          <p className="mt-1.5 text-[12px] text-silver-dim">Tap the number to type any amount — e.g. 150k or 1.5m.</p>

          <input
            type="range"
            min={0}
            max={1000}
            step={1}
            value={yenToSlider(amount)}
            onChange={(e) => setAmount(sliderToYen(Number(e.target.value)))}
            aria-label="Yen amount slider"
            aria-valuetext={`${fmt(amount)} Yen`}
            className="yen-range mt-6 w-full"
            style={{ ["--fill" as string]: `${yenToSlider(amount) / 10}%` }}
          />
          <div className="mt-1 flex justify-between text-[11px] text-white/30">
            <span>{compactYen(YEN_MIN)}</span>
            <span>{compactYen(YEN_MAX)}</span>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {presets.map((p) => {
              const active = p.amount === amount;
              return (
                <button
                  key={p.product.id}
                  type="button"
                  disabled={!p.buyable}
                  onClick={() => setAmount(p.amount)}
                  className={cn(
                    "rounded-xl border px-2.5 py-2 text-left transition-[border-color,background] duration-200",
                    active ? "border-crimson/60 bg-crimson/[0.09] shadow-[0_0_0_3px_rgb(229_22_43/0.1)]" : "border-white/[0.08] bg-white/[0.02] hover:border-white/15",
                    "disabled:opacity-35",
                  )}
                >
                  <span className="tabular block text-[13px] font-semibold">{compactYen(p.amount)}</span>
                  <span className="tabular block text-[11.5px] text-silver-dim">{p.buyable ? robux(p.price) : "Sold out"}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col rounded-2xl border border-white/[0.07] bg-black/25 p-5">
          <div className="flex items-center justify-between gap-2">
            <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-medium", preset ? "border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-200" : "border-white/10 text-silver")}>
              {preset ? "Set amount" : "Custom amount"}
            </span>
            <Segmented
              size="sm"
              value={method}
              onChange={setMethod}
              options={[
                { value: "gamepass", label: "Gamepass" },
                { value: "premium", label: "Premium" },
              ]}
            />
          </div>

          <dl className="tabular mt-5 space-y-1.5 text-[13px]">
            <div className="flex justify-between">
              <dt className="text-silver-dim">{compactYen(amount)}</dt>
              <dd className="text-silver">{robux(price)}</dd>
            </div>
            {method === "premium" && (
              <div className="flex justify-between">
                <dt className="text-silver-dim">Premium −30%</dt>
                <dd className="text-crimson-bright">−{robux(calc.amount)}</dd>
              </div>
            )}
          </dl>
          <div className="mt-3 flex items-baseline justify-between border-t border-white/[0.07] pt-3">
            <span className="text-[13px] font-medium">Total</span>
            <span className="tabular display text-[34px] font-semibold leading-none">{robux(calc.total)}</span>
          </div>
          <p className="mt-2 text-[11.5px] leading-relaxed text-silver-dim">
            {preset ? "Fixed price." : "Custom amounts are priced between our set amounts. Staff confirm the final price in your ticket."}
          </p>

          <div className="mt-auto grid gap-2 pt-5">
            <Button disabled={!available} onClick={() => copyAndOpenDiscord(buildTicketMessage([item], method))}>
              Buy via Discord ticket
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                disabled={!available}
                onClick={() => {
                  slip.add(item);
                  toast.success("Added to order slip", { description: compactYen(amount), action: { label: "View", onClick: () => slip.setOpen(true) } });
                }}
              >
                <ShoppingBag className="size-4" /> Add
              </Button>
              {preset?.product.gamepass_url ? (
                <a href={preset.product.gamepass_url} target="_blank" rel="noopener noreferrer" className="glass inline-flex h-10 items-center justify-center gap-1.5 rounded-full text-sm font-medium text-paper transition hover:bg-white/[0.08]">
                  Gamepass <ExternalLink className="size-3.5" />
                </a>
              ) : (
                <span className="inline-flex h-10 items-center justify-center rounded-full border border-dashed border-white/10 px-2 text-center text-[11.5px] text-white/30">
                  {preset ? "No gamepass" : "Gamepass via ticket"}
                </span>
              )}
            </div>
            {preset?.product.gamepass_url && <p className="text-[11px] leading-relaxed text-silver-dim">Only buy the gamepass after staff confirm your order in the ticket.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
