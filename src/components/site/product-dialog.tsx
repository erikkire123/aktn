"use client";
import { ExternalLink, Minus, Plus, ShoppingBag } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { isBuyable, STOCK_LABEL, tierLabel, unitPrice, type ProductGroup } from "@/lib/catalogue";
import { compactYen, fmt, robux } from "@/lib/format";
import { applyDiscount, PREMIUM_DISCOUNT } from "@/lib/pricing";
import type { PaymentMethod } from "@/lib/types";
import { Button, buttonClass } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { Badge } from "../ui/primitives";
import { Segmented } from "../ui/segmented";
import { buildTicketMessage, copyAndOpenDiscord, MAX_QTY, useOrderSlip } from "./order-slip";
import { ProductVisual } from "./product-visual";

export function ProductDialog({ group, onClose }: { group: ProductGroup | null; onClose: () => void }) {
  const [tierId, setTierId] = useState<string>("");
  const [qty, setQty] = useState(1);
  const [method, setMethod] = useState<PaymentMethod>("gamepass");
  const slip = useOrderSlip();

  useEffect(() => {
    if (group) {
      setTierId((group.tiers.find((t) => isBuyable(t.stock_status)) ?? group.tiers[0]).id);
      setQty(1);
    }
  }, [group]);

  const tier = group?.tiers.find((t) => t.id === tierId) ?? group?.tiers[0];
  const multi = (group?.tiers.length ?? 0) > 1;
  const base = group?.tiers[0];
  const calc = useMemo(() => applyDiscount((tier?.price ?? 0) * qty, method === "premium" ? PREMIUM_DISCOUNT : 0), [tier, qty, method]);
  if (!group || !tier) return <Dialog open={false} onClose={onClose} title="" />;

  const buyable = isBuyable(tier.stock_status);
  const savings = multi && base && tier.bundle_size > base.bundle_size ? 1 - unitPrice(tier) / unitPrice(base) : 0;
  const item = { productId: tier.id, name: tier.name, category: group.category.name, price: tier.price, quantity: qty, yen: tier.yen_amount, gamepass: tier.gamepass_url };

  return (
    <Dialog
      open={!!group}
      onClose={onClose}
      size="lg"
      title={group.name}
      description={group.category.name}
      footer={
        <>
          <Button
            variant="secondary"
            disabled={!buyable}
            onClick={() => {
              slip.add(item);
              toast.success(`Added to order slip`, { description: `${item.name} × ${qty}`, action: { label: "View", onClick: () => slip.setOpen(true) } });
              onClose();
            }}
          >
            <ShoppingBag className="size-4" /> Add to order slip
          </Button>
          {tier.gamepass_url && buyable && (
            <a href={tier.gamepass_url} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary")}>
              Gamepass <ExternalLink className="size-3.5" />
            </a>
          )}
          <Button disabled={!buyable} onClick={() => copyAndOpenDiscord(buildTicketMessage([item], method))}>
            Buy via Discord ticket
          </Button>
        </>
      }
    >
      <div className="grid gap-6 sm:grid-cols-[200px_1fr]">
        <div className="overflow-hidden rounded-2xl border border-white/[0.06] sm:aspect-square">
          <div className="aspect-[16/9] sm:aspect-auto sm:h-full">
            <ProductVisual slug={group.category.slug} image={tier.image_url ?? group.image} name={group.name} />
          </div>
        </div>
        <div className="space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={STOCK_LABEL[tier.stock_status].tone}>{STOCK_LABEL[tier.stock_status].label}</Badge>
              {tier.yen_amount > 0 && <Badge>{compactYen(tier.yen_amount)} per purchase</Badge>}
            </div>
            {tier.description && <p className="mt-2.5 text-[14px] leading-relaxed text-silver">{tier.description}</p>}
          </div>

          {multi && (
            <div>
              <p className="mb-2 text-[13px] font-medium text-silver">{tier.yen_amount > 0 ? "Amount" : "Bundle"}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {group.tiers.map((t) => {
                  const active = t.id === tier.id;
                  const ok = isBuyable(t.stock_status);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={!ok}
                      onClick={() => setTierId(t.id)}
                      className={`rounded-xl border px-3 py-2.5 text-left transition ${active ? "border-crimson/60 bg-crimson/[0.08] shadow-[0_0_0_3px_rgb(229_22_43/0.1)]" : "border-white/[0.08] bg-white/[0.02] hover:border-white/15"} disabled:opacity-35`}
                    >
                      <span className="tabular block text-[13px] font-semibold">{tierLabel(t, true)}</span>
                      <span className="tabular block text-[12px] text-silver-dim">{robux(t.price)}</span>
                    </button>
                  );
                })}
              </div>
              {savings > 0.005 && (
                <p className="tabular mt-2 text-[12px] text-silver-dim">
                  {fmt(Math.round(unitPrice(tier) * 1000) / 1000)} R$ each — <span className="text-paper">{Math.round(savings * 100)}% less per unit</span> than buying singles.
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="mb-2 text-[13px] font-medium text-silver">Quantity</p>
              <div className="inline-flex items-center rounded-full border border-white/[0.08] bg-white/[0.03]">
                <button type="button" className="p-2.5 text-silver hover:text-paper disabled:opacity-30" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity">
                  <Minus className="size-4" />
                </button>
                <input
                  aria-label="Quantity"
                  type="number"
                  min={1}
                  max={MAX_QTY}
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Math.min(MAX_QTY, Math.floor(Number(e.target.value) || 1))))}
                  className="tabular w-12 bg-transparent text-center text-sm font-medium outline-none"
                />
                <button type="button" className="p-2.5 text-silver hover:text-paper disabled:opacity-30" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} disabled={qty >= MAX_QTY} aria-label="Increase quantity">
                  <Plus className="size-4" />
                </button>
              </div>
            </div>
            <div>
              <p className="mb-2 text-[13px] font-medium text-silver">Paying with</p>
              <Segmented
                value={method}
                onChange={setMethod}
                options={[
                  { value: "gamepass", label: "Gamepass" },
                  { value: "premium", label: "Premium" },
                ]}
              />
            </div>
          </div>

          <dl className="space-y-1.5 rounded-2xl border border-white/[0.06] bg-black/20 p-4 text-[13px]">
            <div className="flex justify-between">
              <dt className="text-silver-dim">
                {robux(tier.price)} × {qty}
              </dt>
              <dd className="tabular text-silver">{robux(calc.subtotal)}</dd>
            </div>
            {method === "premium" && (
              <div className="flex justify-between">
                <dt className="text-silver-dim">Premium discount ({fmt(calc.subtotal)} × 30%)</dt>
                <dd className="tabular text-crimson-bright">−{robux(calc.amount)}</dd>
              </div>
            )}
            {tier.yen_amount > 0 && (
              <div className="flex justify-between">
                <dt className="text-silver-dim">You receive</dt>
                <dd className="tabular text-silver">{compactYen(tier.yen_amount * qty)}</dd>
              </div>
            )}
            <div className="flex items-baseline justify-between border-t border-white/[0.06] pt-2.5">
              <dt className="font-medium text-paper">Total</dt>
              <dd className="tabular display text-2xl font-semibold">{robux(calc.total)}</dd>
            </div>
            <p className="pt-1 text-[11.5px] leading-relaxed text-silver-dim">
              {method === "gamepass"
                ? `Gamepass prices already include Roblox's 30% fee. A trusted middleman handles every Gamepass deal${tier.gamepass_url ? " — only buy the gamepass after staff confirm your order in the ticket" : ""}.`
                : "Mention Premium when you open your ticket."}
            </p>
          </dl>
        </div>
      </div>
    </Dialog>
  );
}
