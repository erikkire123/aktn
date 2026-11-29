"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { DISCORD } from "@/lib/config";
import { fmt, robux } from "@/lib/format";
import { stackDiscounts } from "@/lib/pricing";
import type { PaymentMethod } from "@/lib/types";
import { Button } from "../ui/button";
import { Segmented } from "../ui/segmented";
import { DiscordIcon } from "./discord-icon";
import { useMe, type Me } from "./me";

/* ------------------------------------------------------------------ */
/* Items                                                               */
/* ------------------------------------------------------------------ */

export interface SlipItem {
  productId: string;
  kind: "yen" | "bundle" | "item";
  name: string; // product name as listed
  baseName: string; // "Release Crate" for bundles
  bundle: number; // units per purchase
  category: string;
  price: number;
  quantity: number;
  yen: number; // Yen per purchase
  gamepass?: string | null;
}

/** Max Yen per order — bigger or custom amounts go through a Discord ticket. */
export const MAX_YEN = 5_000_000;
export const MAX_QTY = 999;

const yenWords = (n: number) => {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(2)}m Yen`;
  if (n >= 1_000) return `${+(n / 1_000).toFixed(2)}k Yen`;
  return `${n} Yen`;
};
const plural = (word: string, n: number) => (n === 1 ? word : /s$/i.test(word) ? word : `${word}s`);

/** "1k Yen", "20 Release Crates", "2× Headless" */
export function itemLabel(i: Pick<SlipItem, "kind" | "name" | "baseName" | "bundle" | "yen">, qty: number) {
  if (i.kind === "yen") return yenWords(i.yen * qty);
  if (i.kind === "bundle") {
    const total = i.bundle * qty;
    return `${fmt(total)} ${plural(i.baseName, total)}`;
  }
  return qty > 1 ? `${qty}× ${i.name}` : i.name;
}

export function slipTotals(items: SlipItem[], method: PaymentMethod, rankDiscount: number, rankName?: string) {
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  return stackDiscounts(subtotal, { paymentMethod: method, rankDiscount, rankName });
}

export function buildTicketMessage(items: SlipItem[], method: PaymentMethod, me: Me | null) {
  const rank = me?.signedIn ? me.rank : null;
  const t = slipTotals(items, method, rank?.discount ?? 0, rank?.name);
  const lines: string[] = ["**AKTN Store order**", ""];
  for (const i of items) {
    lines.push(`• ${itemLabel(i, i.quantity)} — ${fmt(i.price * i.quantity)} R$`);
    if (i.gamepass) lines.push(`  ↳ Gamepass: ${i.gamepass}`);
  }
  lines.push("");
  lines.push(`Payment: ${method === "plus" ? "Roblox Plus" : "Gamepass"}`);
  if (t.amount > 0) {
    lines.push(`Subtotal: ${fmt(t.subtotal)} R$`);
    if (t.plusAmount) lines.push(`Plus −30%: −${fmt(t.plusAmount)} R$`);
    if (t.rankAmount && rank) lines.push(`${rank.name} −${rank.discount}%: −${fmt(t.rankAmount)} R$`);
  }
  lines.push(`**Total: ${fmt(t.total)} R$**`);
  lines.push("");
  lines.push(`Roblox username: ${me?.signedIn && me.robloxUsername ? me.robloxUsername : ""}`);
  return lines.join("\n");
}

export async function copyOrder(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Order copied", { description: "Paste it into your purchase ticket on Discord.", action: { label: "Open Discord", onClick: () => window.open(DISCORD.primary, "_blank", "noopener,noreferrer") } });
    return true;
  } catch {
    toast.error("Couldn't copy automatically", { description: "Your browser blocked clipboard access — select the text and copy it manually." });
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Context                                                             */
/* ------------------------------------------------------------------ */

interface SlipCtx {
  items: SlipItem[];
  count: number;
  /** returns false if it would exceed the Yen limit */
  add: (item: SlipItem) => boolean;
  setQty: (id: string, q: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  yenRoom: (excludeId?: string) => number;
  open: boolean;
  setOpen: (o: boolean) => void;
  method: PaymentMethod;
  setMethod: (m: PaymentMethod) => void;
}

const Ctx = createContext<SlipCtx | null>(null);
const KEY = "aktn-order-slip-v2";

export function OrderSlipProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<SlipItem[]>([]);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>("gamepass");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems((JSON.parse(raw) as SlipItem[]).filter((i) => i && i.kind));
      const m = localStorage.getItem(`${KEY}-method`);
      if (m === "plus" || m === "gamepass") setMethod(m);
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
      localStorage.setItem(`${KEY}-method`, method);
    } catch {}
  }, [items, method, ready]);

  const yenRoom = useCallback((excludeId?: string) => MAX_YEN - items.filter((i) => i.productId !== excludeId).reduce((s, i) => s + i.yen * i.quantity, 0), [items]);

  const add = useCallback(
    (item: SlipItem) => {
      const existing = items.find((p) => p.productId === item.productId);
      const nextQty = Math.min(MAX_QTY, (existing?.quantity ?? 0) + item.quantity);
      if (item.yen > 0 && item.yen * nextQty > yenRoom(item.productId)) {
        toast.error("Yen limit reached", { description: `Orders can include up to ${yenWords(MAX_YEN)}. For more, ask in a Discord ticket.` });
        return false;
      }
      setItems((prev) => (existing ? prev.map((p) => (p.productId === item.productId ? { ...p, quantity: nextQty } : p)) : [...prev, item]));
      return true;
    },
    [items, yenRoom],
  );
  const setQty = useCallback(
    (id: string, q: number) =>
      setItems((prev) =>
        prev.map((p) => {
          if (p.productId !== id) return p;
          let qty = Math.max(1, Math.min(MAX_QTY, q));
          if (p.yen > 0) {
            const room = MAX_YEN - prev.filter((x) => x.productId !== id).reduce((s, x) => s + x.yen * x.quantity, 0);
            qty = Math.max(1, Math.min(qty, Math.floor(room / p.yen)));
          }
          return { ...p, quantity: qty };
        }),
      ),
    [],
  );
  const remove = useCallback((id: string) => setItems((prev) => prev.filter((p) => p.productId !== id)), []);
  const clear = useCallback(() => setItems([]), []);
  const count = items.length;

  return (
    <Ctx.Provider value={{ items, count, add, setQty, remove, clear, yenRoom, open, setOpen, method, setMethod }}>
      {children}
      <OrderSlipDrawer />
    </Ctx.Provider>
  );
}

export function useOrderSlip() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useOrderSlip outside provider");
  return c;
}

/* ------------------------------------------------------------------ */
/* Price breakdown (shared by slip, product dialog, Yen picker)        */
/* ------------------------------------------------------------------ */

export function PriceBreakdown({ subtotal, method, compact }: { subtotal: number; method: PaymentMethod; compact?: boolean }) {
  const me = useMe();
  const rank = me?.signedIn ? me.rank : null;
  const t = stackDiscounts(subtotal, { paymentMethod: method, rankDiscount: rank?.discount ?? 0, rankName: rank?.name });
  return (
    <div>
      <dl className="tabular space-y-1.5 text-[13px]">
        {t.amount > 0 && (
          <div className="flex justify-between">
            <dt className="text-silver-dim">Price</dt>
            <dd className="text-silver line-through decoration-white/30">{robux(t.subtotal)}</dd>
          </div>
        )}
        {t.plusAmount > 0 && (
          <div className="flex justify-between">
            <dt className="text-silver-dim">Plus −30% (no Roblox tax)</dt>
            <dd className="text-crimson-bright">−{robux(t.plusAmount)}</dd>
          </div>
        )}
        {t.rankAmount > 0 && rank && (
          <div className="flex justify-between">
            <dt className="text-silver-dim">
              {rank.name} −{rank.discount}%
            </dt>
            <dd className="text-crimson-bright">−{robux(t.rankAmount)}</dd>
          </div>
        )}
      </dl>
      <div className={`flex items-baseline justify-between ${t.amount > 0 ? "mt-2.5 border-t border-white/[0.07] pt-2.5" : ""}`}>
        <span className="text-[13px] font-medium">Total</span>
        <span className={`tabular display font-semibold leading-none ${compact ? "text-2xl" : "text-[32px]"}`}>{robux(t.total)}</span>
      </div>
      {!rank && me?.signedIn === false && <p className="mt-2 text-[11.5px] text-silver-dim">Log in to see your rank discount here.</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Drawer                                                              */
/* ------------------------------------------------------------------ */

function OrderSlipDrawer() {
  const { items, open, setOpen, setQty, remove, clear, method, setMethod } = useOrderSlip();
  const me = useMe();
  const [mounted, setMounted] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, setOpen]);
  useEffect(() => setCopied(false), [items, method]);

  const subtotal = useMemo(() => items.reduce((s, i) => s + i.price * i.quantity, 0), [items]);
  const yen = useMemo(() => items.reduce((s, i) => s + i.yen * i.quantity, 0), [items]);
  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="Order slip">
          <motion.div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
          <motion.aside
            className="glass-strong absolute inset-x-2 bottom-2 top-16 flex flex-col rounded-3xl sm:inset-x-auto sm:inset-y-2 sm:right-2 sm:w-[min(28rem,calc(100%-1rem))]"
            initial={{ y: "105%" }}
            animate={{ y: 0 }}
            exit={{ y: "105%" }}
            transition={{ type: "spring", stiffness: 380, damping: 40 }}
          >
            <header className="flex items-center justify-between px-6 pb-3 pt-5">
              <div>
                <h2 className="display text-lg font-semibold">Your order</h2>
                <p className="text-[13px] text-silver-dim">Copy it, then paste it in a Discord ticket.</p>
              </div>
              <button onClick={() => setOpen(false)} className="rounded-full p-2 text-silver-dim hover:bg-white/5 hover:text-paper" aria-label="Close order slip">
                <X className="size-4" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-6">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center pb-16 text-center">
                  <ShoppingBag className="mb-3 size-7 text-white/20" />
                  <p className="text-sm font-medium">Nothing here yet</p>
                  <p className="mt-1 max-w-[16rem] text-[13px] text-silver-dim">Add Yen, crates or items from the shop.</p>
                </div>
              ) : (
                <ul className="divide-y divide-white/[0.06]">
                  {items.map((i) => (
                    <li key={i.productId} className="flex items-center gap-3 py-3.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-medium">{itemLabel(i, i.quantity)}</p>
                        <p className="tabular text-[12px] text-silver-dim">
                          {i.quantity > 1 ? `${i.quantity} × ${robux(i.price)}` : i.category}
                        </p>
                      </div>
                      <div className="flex items-center rounded-full border border-white/[0.08] bg-white/[0.03]">
                        <button className="p-1.5 text-silver hover:text-paper" onClick={() => (i.quantity > 1 ? setQty(i.productId, i.quantity - 1) : remove(i.productId))} aria-label={`Fewer ${i.name}`}>
                          {i.quantity > 1 ? <Minus className="size-3.5" /> : <Trash2 className="size-3.5" />}
                        </button>
                        <span className="tabular w-7 text-center text-[13px]">{i.quantity}</span>
                        <button className="p-1.5 text-silver hover:text-paper" onClick={() => setQty(i.productId, i.quantity + 1)} aria-label={`More ${i.name}`}>
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                      <p className="tabular w-20 text-right text-sm font-medium">{robux(i.price * i.quantity)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <footer className="space-y-4 border-t border-white/[0.06] px-6 pb-5 pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] text-silver">Paying with</span>
                  <Segmented
                    size="sm"
                    value={method}
                    onChange={setMethod}
                    options={[
                      { value: "gamepass", label: "Gamepass" },
                      { value: "plus", label: "Plus −30%" },
                    ]}
                  />
                </div>
                {yen > 0 && (
                  <p className="tabular text-[12px] text-silver-dim">
                    Yen in this order: {fmt(yen)} of {fmt(MAX_YEN)} max
                  </p>
                )}
                <PriceBreakdown subtotal={subtotal} method={method} />
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    onClick={async () => {
                      if (await copyOrder(buildTicketMessage(items, method, me))) setCopied(true);
                    }}
                  >
                    {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                    {copied ? "Copied" : "Copy order"}
                  </Button>
                  <a href={DISCORD.primary} target="_blank" rel="noopener noreferrer" className="glass inline-flex h-10 items-center justify-center gap-2 rounded-full text-sm font-medium transition hover:bg-white/[0.08]">
                    <DiscordIcon className="size-4" /> Open Discord
                  </a>
                </div>
                <div className="flex items-center justify-between text-[12px] text-silver-dim">
                  <span>Staff confirm the final price in your ticket.</span>
                  <button onClick={clear} className="hover:text-paper">
                    Clear
                  </button>
                </div>
              </footer>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function OrderSlipButton() {
  const { count, setOpen } = useOrderSlip();
  return (
    <button
      onClick={() => setOpen(true)}
      className="relative inline-flex size-9 items-center justify-center rounded-full text-silver transition hover:bg-white/[0.06] hover:text-paper"
      aria-label={`Open your order (${count} items)`}
    >
      <ShoppingBag className="size-[18px]" />
      <AnimatePresence>
        {count > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            className="tabular absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-crimson px-1 text-[10px] font-semibold text-white"
          >
            {count}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

/** Build a slip item from a product. */
export function toSlipItem(p: { id: string; name: string; group_name: string | null; bundle_size: number; yen_amount: number; price: number; gamepass_url: string | null }, category: string, quantity: number): SlipItem {
  const kind: SlipItem["kind"] = p.yen_amount > 0 ? "yen" : p.group_name && p.bundle_size > 1 ? "bundle" : p.group_name ? "bundle" : "item";
  return { productId: p.id, kind, name: p.name, baseName: p.group_name ?? p.name, bundle: p.bundle_size, category, price: p.price, quantity, yen: p.yen_amount, gamepass: p.gamepass_url };
}
