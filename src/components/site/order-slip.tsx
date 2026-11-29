"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ClipboardCopy, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { DISCORD } from "@/lib/config";
import { compactYen, fmt, robux } from "@/lib/format";
import { applyDiscount, PREMIUM_DISCOUNT } from "@/lib/pricing";
import type { PaymentMethod } from "@/lib/types";
import { Button } from "../ui/button";
import { Segmented } from "../ui/segmented";

export interface SlipItem {
  productId: string;
  name: string;
  category: string;
  price: number;
  quantity: number;
  yen: number;
  gamepass?: string | null;
}

interface SlipCtx {
  items: SlipItem[];
  count: number;
  add: (item: SlipItem) => void;
  setQty: (id: string, q: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  open: boolean;
  setOpen: (o: boolean) => void;
}

const Ctx = createContext<SlipCtx | null>(null);
const KEY = "aktn-order-slip-v1";
export const MAX_QTY = 999;

export function OrderSlipProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<SlipItem[]>([]);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {}
  }, [items, ready]);

  const add = useCallback((item: SlipItem) => {
    setItems((prev) => {
      const ex = prev.find((p) => p.productId === item.productId);
      if (ex) return prev.map((p) => (p.productId === item.productId ? { ...p, quantity: Math.min(MAX_QTY, p.quantity + item.quantity) } : p));
      return [...prev, item];
    });
  }, []);
  const setQty = useCallback((id: string, q: number) => setItems((prev) => prev.map((p) => (p.productId === id ? { ...p, quantity: Math.max(1, Math.min(MAX_QTY, q)) } : p))), []);
  const remove = useCallback((id: string) => setItems((prev) => prev.filter((p) => p.productId !== id)), []);
  const clear = useCallback(() => setItems([]), []);
  const count = items.reduce((s, i) => s + i.quantity, 0);

  return (
    <Ctx.Provider value={{ items, count, add, setQty, remove, clear, open, setOpen }}>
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

export function buildTicketMessage(items: SlipItem[], method: PaymentMethod) {
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const calc = applyDiscount(subtotal, method === "premium" ? PREMIUM_DISCOUNT : 0);
  const lines = items.map((i) => `• ${i.name} × ${i.quantity} — ${fmt(i.price * i.quantity)} R$${i.gamepass ? `\n  Gamepass: ${i.gamepass}` : ""}`);
  return [
    "**AKTN STORE — order request**",
    ...lines,
    "",
    `Payment method: ${method === "premium" ? "Roblox Premium (30% off)" : "Robux via Gamepass"}`,
    `Subtotal: ${fmt(calc.subtotal)} R$`,
    method === "premium" ? `Premium discount (−30%): −${fmt(calc.amount)} R$` : null,
    `Estimated total: ${fmt(calc.total)} R$`,
    "",
    "Roblox username: ",
  ]
    .filter((l) => l !== null)
    .join("\n");
}

export async function copyAndOpenDiscord(text: string) {
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch {}
  window.open(DISCORD.primary, "_blank", "noopener,noreferrer");
  if (copied) toast.success("Order copied", { description: "Open a ticket in the Discord server and paste it in." });
  else toast("Discord opened", { description: "Open a ticket and list the items you want." });
}

function OrderSlipDrawer() {
  const { items, open, setOpen, setQty, remove, clear } = useOrderSlip();
  const [method, setMethod] = useState<PaymentMethod>("gamepass");
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  const subtotal = useMemo(() => items.reduce((s, i) => s + i.price * i.quantity, 0), [items]);
  const yen = useMemo(() => items.reduce((s, i) => s + i.yen * i.quantity, 0), [items]);
  const calc = applyDiscount(subtotal, method === "premium" ? PREMIUM_DISCOUNT : 0);
  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="Order slip">
          <motion.div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
          <motion.aside
            className="glass-strong absolute inset-y-2 right-2 flex w-[calc(100%-1rem)] max-w-md flex-col rounded-3xl"
            initial={{ x: "105%" }}
            animate={{ x: 0 }}
            exit={{ x: "105%" }}
            transition={{ type: "spring", stiffness: 380, damping: 40 }}
          >
            <header className="flex items-center justify-between px-6 pb-4 pt-6">
              <div>
                <h2 className="display text-lg font-semibold">Order slip</h2>
                <p className="text-[13px] text-silver-dim">Build your order, then send it in a Discord ticket.</p>
              </div>
              <button onClick={() => setOpen(false)} className="rounded-full p-2 text-silver-dim hover:bg-white/5 hover:text-paper" aria-label="Close order slip">
                <X className="size-4" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-6">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center pb-16 text-center">
                  <ShoppingBag className="mb-3 size-7 text-white/20" />
                  <p className="text-sm font-medium">Your slip is empty</p>
                  <p className="mt-1 max-w-[16rem] text-[13px] text-silver-dim">Add Yen, crates or items from the marketplace to build an order.</p>
                </div>
              ) : (
                <ul className="divide-y divide-white/[0.06]">
                  {items.map((i) => (
                    <li key={i.productId} className="flex items-center gap-3 py-3.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{i.name}</p>
                        <p className="text-[12px] text-silver-dim">
                          {i.category} · {robux(i.price)} each
                        </p>
                      </div>
                      <div className="flex items-center rounded-full border border-white/[0.08] bg-white/[0.03]">
                        <button className="p-1.5 text-silver hover:text-paper" onClick={() => (i.quantity > 1 ? setQty(i.productId, i.quantity - 1) : remove(i.productId))} aria-label={`Decrease ${i.name}`}>
                          {i.quantity > 1 ? <Minus className="size-3.5" /> : <Trash2 className="size-3.5" />}
                        </button>
                        <span className="tabular w-7 text-center text-[13px]">{i.quantity}</span>
                        <button className="p-1.5 text-silver hover:text-paper" onClick={() => setQty(i.productId, i.quantity + 1)} aria-label={`Increase ${i.name}`}>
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
              <footer className="space-y-4 border-t border-white/[0.06] px-6 py-5">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] text-silver">Paying with</span>
                  <Segmented
                    size="sm"
                    value={method}
                    onChange={setMethod}
                    options={[
                      { value: "gamepass", label: "Gamepass" },
                      { value: "premium", label: "Premium −30%" },
                    ]}
                  />
                </div>
                <dl className="space-y-1.5 text-[13px]">
                  <Row k="Subtotal" v={robux(calc.subtotal)} />
                  {method === "premium" && <Row k={`Premium discount (${fmt(calc.subtotal)} × 30%)`} v={`−${robux(calc.amount)}`} accent />}
                  {yen > 0 && <Row k="Yen included" v={compactYen(yen)} />}
                  <div className="flex items-baseline justify-between pt-2">
                    <dt className="text-sm font-medium">Estimated total</dt>
                    <dd className="tabular display text-2xl font-semibold">{robux(calc.total)}</dd>
                  </div>
                </dl>
                <p className="text-[12px] leading-relaxed text-silver-dim">
                  Staff confirm the final price in your ticket. Loyalty rank discounts are applied there too — only the single highest discount counts.
                </p>
                <div className="flex gap-2">
                  <Button variant="ghost" size="md" onClick={clear}>
                    Clear
                  </Button>
                  <Button className="flex-1" onClick={() => copyAndOpenDiscord(buildTicketMessage(items, method))}>
                    <ClipboardCopy className="size-4" />
                    Copy order & open Discord
                  </Button>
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

function Row({ k, v, accent }: { k: string; v: string; accent?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className="text-silver-dim">{k}</dt>
      <dd className={accent ? "tabular text-crimson-bright" : "tabular text-silver"}>{v}</dd>
    </div>
  );
}

export function OrderSlipButton() {
  const { count, setOpen } = useOrderSlip();
  return (
    <button
      onClick={() => setOpen(true)}
      className="relative inline-flex size-9 items-center justify-center rounded-full text-silver transition hover:bg-white/[0.06] hover:text-paper"
      aria-label={`Open order slip (${count} items)`}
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
            {count > 99 ? "99+" : count}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

