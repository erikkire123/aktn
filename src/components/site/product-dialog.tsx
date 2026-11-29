"use client";
import { Check, Copy, ExternalLink, Minus, Plus, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { isBuyable, STOCK_LABEL, tierLabel, unitPrice, type ProductGroup } from "@/lib/catalogue";
import { fmt, robux } from "@/lib/format";
import { Button, buttonClass } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { Badge } from "../ui/primitives";
import { Segmented } from "../ui/segmented";
import { useMe } from "./me";
import { buildTicketMessage, copyOrder, itemLabel, MAX_QTY, PriceBreakdown, toSlipItem, useOrderSlip } from "./order-slip";
import { ProductVisual } from "./product-visual";

export function ProductDialog({ group, onClose }: { group: ProductGroup | null; onClose: () => void }) {
  const [tierId, setTierId] = useState<string>("");
  const [qty, setQty] = useState(1);
  const [copied, setCopied] = useState(false);
  const slip = useOrderSlip();
  const me = useMe();

  useEffect(() => {
    if (group) {
      setTierId((group.tiers.find((t) => isBuyable(t.stock_status)) ?? group.tiers[0]).id);
      setQty(1);
      setCopied(false);
    }
  }, [group]);
  useEffect(() => setCopied(false), [tierId, qty, slip.method]);

  const tier = group?.tiers.find((t) => t.id === tierId) ?? group?.tiers[0];
  if (!group || !tier) return <Dialog open={false} onClose={onClose} title="" />;

  const multi = group.tiers.length > 1;
  const base = group.tiers[0];
  const buyable = isBuyable(tier.stock_status);
  const savings = multi && tier.bundle_size > base.bundle_size ? 1 - unitPrice(tier) / unitPrice(base) : 0;
  const item = toSlipItem(tier, group.category.name, qty);

  return (
    <Dialog
      open={!!group}
      onClose={onClose}
      size="lg"
      title={group.name}
      description={group.category.name}
      footer={
        <>
          {tier.gamepass_url && buyable && (
            <a href={tier.gamepass_url} target="_blank" rel="noopener noreferrer" className={buttonClass("ghost", "md", "mr-auto")}>
              Gamepass <ExternalLink className="size-3.5" />
            </a>
          )}
          <Button
            variant="secondary"
            disabled={!buyable}
            onClick={async () => {
              if (await copyOrder(buildTicketMessage([item], slip.method, me))) setCopied(true);
            }}
          >
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Copied" : "Copy order"}
          </Button>
          <Button
            disabled={!buyable}
            onClick={() => {
              if (!slip.add(item)) return;
              toast.success("Added to your order", { description: itemLabel(item, qty), action: { label: "View", onClick: () => slip.setOpen(true) } });
              onClose();
            }}
          >
            <ShoppingBag className="size-4" /> Add to order
          </Button>
        </>
      }
    >
      <div className="grid gap-6 sm:grid-cols-[190px_1fr]">
        <div className="hidden overflow-hidden rounded-2xl border border-white/[0.06] sm:block sm:aspect-square">
          <ProductVisual slug={group.category.slug} image={tier.image_url ?? group.image} name={group.name} />
        </div>
        <div className="space-y-5">
          <div>
            {tier.stock_status !== "in_stock" && <Badge tone={STOCK_LABEL[tier.stock_status].tone}>{STOCK_LABEL[tier.stock_status].label}</Badge>}
            {tier.description && <p className="mt-2 text-[14px] leading-relaxed text-silver">{tier.description}</p>}
          </div>

          {multi && (
            <div>
              <p className="mb-2 text-[13px] font-medium text-silver">Bundle size</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {group.tiers.map((t) => {
                  const active = t.id === tier.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={!isBuyable(t.stock_status)}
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
                  {fmt(Math.round(unitPrice(tier) * 1000) / 1000)} R$ each · <span className="text-paper">{Math.round(savings * 100)}% cheaper per crate</span> than singles
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-end justify-between gap-3">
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
            <Segmented
              value={slip.method}
              onChange={slip.setMethod}
              options={[
                { value: "gamepass", label: "Gamepass" },
                { value: "plus", label: "Plus −30%" },
              ]}
            />
          </div>

          <div className="rounded-2xl border border-white/[0.06] bg-black/25 p-4">
            <p className="mb-3 text-[13px] text-silver-dim">
              You get <span className="font-medium text-paper">{itemLabel(item, qty)}</span>
            </p>
            <PriceBreakdown subtotal={tier.price * qty} method={slip.method} compact />
            <p className="mt-3 text-[11.5px] leading-relaxed text-silver-dim">
              {slip.method === "gamepass"
                ? `Gamepass prices include Roblox's 30% tax. A trusted middleman handles every Gamepass deal${tier.gamepass_url ? " — only buy the gamepass after staff confirm your order" : ""}.`
                : "Plus transfers skip Roblox's 30% tax, so you pay 30% less. Mention Plus in your ticket."}
            </p>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
