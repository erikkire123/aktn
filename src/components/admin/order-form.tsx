"use client";
import { Check, ChevronsUpDown, Plus, Trash2, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { customerRoleRank, deleteOrder, saveOrder, setOrderStatus } from "@/app/admin/_actions/orders";
import { RANKS } from "@/lib/ranks";
import { compactYen, cn, fmt, robux } from "@/lib/format";
import { parseYen, snapYen, YEN_MIN, yenPrice } from "@/lib/yen";
import { toast } from "sonner";
import { calculateOrder, type CalcLine, type DiscountMode } from "@/lib/order-calc";
import { RANK_STYLE } from "@/lib/ranks";
import type { Category, Order, OrderItem, OrderStatus, PaymentMethod, Product } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { Button } from "../ui/button";
import { ConfirmDialog } from "../ui/dialog";
import { Label } from "../ui/primitives";
import { Segmented } from "../ui/segmented";
import { CustomerDialog } from "./customer-dialog";
import { STATUS_LABEL, StatusBadge } from "./ui";

export interface CustomerOption {
  id: string;
  roblox_username: string;
  completed_orders: number;
  total_spent: number;
}

interface Line {
  key: string;
  product_id: string | null;
  existing_item_id?: string;
  custom_yen?: number;
  custom_price?: number;
  quantity: number;
  // snapshot for existing lines
  snapshot?: { name: string; category: string; unit_price: number; yen: number };
}

const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16);
};

let seq = 0;
const nextKey = () => `l${++seq}`;

export function OrderForm({
  customers: initialCustomers,
  categories,
  products,
  order,
  canDelete,
  presetCustomer,
}: {
  customers: CustomerOption[];
  categories: Category[];
  products: Product[];
  order?: Order & { items: OrderItem[] };
  canDelete: boolean;
  presetCustomer?: string;
}) {
  const router = useRouter();
  const { run, pending } = useAction();
  const [customers, setCustomers] = useState(initialCustomers);
  const [customerId, setCustomerId] = useState(order?.customer_id ?? presetCustomer ?? "");
  const [status, setStatus] = useState<OrderStatus>(order?.status ?? "pending");
  const [payment, setPayment] = useState<PaymentMethod>(order?.payment_method ?? "gamepass");
  const [when, setWhen] = useState(toLocalInput(order?.transaction_at ?? new Date().toISOString()));
  // Older orders often have no known date — staff can leave it out.
  const [dateUnknown, setDateUnknown] = useState(order ? order.transaction_at === null : false);
  const [notes, setNotes] = useState(order?.notes ?? "");
  const [discountMode, setDiscountMode] = useState<"auto" | "keep" | "manual">(order ? "keep" : "auto");
  const [manualPct, setManualPct] = useState<number>(order ? Number(order.discount_percent) : 0);
  const [lines, setLines] = useState<Line[]>(
    order
      ? order.items.map((i) => ({
          key: nextKey(),
          product_id: i.product_id,
          existing_item_id: i.id,
          quantity: i.quantity,
          snapshot: { name: i.product_name, category: i.category_name, unit_price: i.unit_price, yen: i.yen_amount },
        }))
      : [],
  );
  const [newCustomer, setNewCustomer] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const pmap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const cmap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const customer = customers.find((c) => c.id === customerId);

  // Customer history EXCLUDING this order (so the rank is the one they held when ordering).
  const history = useMemo(() => {
    if (!customer) return { orders: 0, spent: 0 };
    let { completed_orders: orders, total_spent: spent } = customer;
    if (order && order.status === "completed" && order.customer_id === customer.id) {
      orders -= 1;
      spent -= order.total;
    }
    return { orders: Math.max(0, orders), spent: Math.max(0, spent) };
  }, [customer, order]);

  const yenScale = useMemo(() => {
    const yenCat = categories.find((c) => c.slug === "yen");
    return products.filter((p) => p.category_id === yenCat?.id && p.yen_amount > 0).map((p) => ({ amount: p.yen_amount, price: p.price }));
  }, [products, categories]);
  const [customYen, setCustomYen] = useState("");
  const [customPrice, setCustomPrice] = useState("");
  const suggested = (() => {
    const n = parseYen(customYen);
    return n && n >= YEN_MIN ? yenPrice(snapYen(n), yenScale) : null;
  })();

  const calcLines: CalcLine[] = lines.flatMap((l) => {
    if (l.custom_yen) return [{ product_id: null, product_name: `Custom Yen — ${compactYen(l.custom_yen)}`, category_name: "Yen", unit_price: l.custom_price ?? 0, quantity: l.quantity, yen_amount: l.custom_yen }];
    if (l.snapshot) return [{ product_id: l.product_id, product_name: l.snapshot.name, category_name: l.snapshot.category, unit_price: l.snapshot.unit_price, quantity: l.quantity, yen_amount: l.snapshot.yen }];
    const p = l.product_id ? pmap.get(l.product_id) : null;
    if (!p) return [];
    return [{ product_id: p.id, product_name: p.name, category_name: cmap.get(p.category_id)?.name ?? "", unit_price: p.price, quantity: l.quantity, yen_amount: p.yen_amount }];
  });

  const discount: DiscountMode =
    discountMode === "manual" ? { mode: "manual", percent: manualPct } : discountMode === "keep" && order ? { mode: "keep", percent: Number(order.discount_percent), source: order.discount_source } : { mode: "auto" };
  // Rank from the customer's Discord roles (e.g. a "VIP Customer" role) — the higher rank wins.
  const [roleRankId, setRoleRankId] = useState<string | null>(null);
  useEffect(() => {
    setRoleRankId(null);
    if (!customerId) return;
    let live = true;
    customerRoleRank(customerId).then((r) => live && r.ok && setRoleRankId(r.data?.id ?? null));
    return () => {
      live = false;
    };
  }, [customerId]);
  const roleRank = RANKS.find((r) => r.id === roleRankId) ?? null;
  const calc = calculateOrder(calcLines, payment, history, discount, roleRank);
  const autoCalc = calculateOrder(calcLines, payment, history, { mode: "auto" }, roleRank);

  const addLine = (productId: string) => {
    if (!productId) return;
    setLines((ls) => {
      const ex = ls.find((l) => !l.snapshot && l.product_id === productId);
      if (ex) return ls.map((l) => (l === ex ? { ...l, quantity: l.quantity + 1 } : l));
      return [...ls, { key: nextKey(), product_id: productId, quantity: 1 }];
    });
  };

  const submit = async () => {
    const r = await run(
      () =>
        saveOrder({
          id: order?.id,
          customer_id: customerId,
          status,
          payment_method: payment,
          transaction_at: dateUnknown ? null : new Date(when).toISOString(),
          notes,
          items: lines.map((l) => ({ product_id: l.product_id, existing_item_id: l.existing_item_id, custom_yen: l.existing_item_id ? undefined : l.custom_yen, custom_price: l.existing_item_id ? undefined : l.custom_price, quantity: l.quantity })),
          discount: discountMode === "manual" ? { mode: "manual", percent: manualPct } : discountMode === "keep" && order ? { mode: "keep" } : { mode: "auto" },
        }),
      { refresh: !!order },
    );
    if (r.ok && r.data && !order) router.push(`/admin/orders/${r.data.id}`);
  };

  const quickStatus = async (s: OrderStatus) => {
    if (!order) return setStatus(s);
    const r = await run(() => setOrderStatus(order.id, s));
    if (r.ok) setStatus(s);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        {order && (
          <div className="glass flex flex-wrap items-center gap-2 rounded-2xl p-3">
            <span className="px-2 text-[13px] text-silver-dim">Quick status</span>
            {(["pending", "completed", "cancelled", "refunded"] as OrderStatus[]).map((s) => (
              <Button key={s} size="sm" variant={order.status === s ? "secondary" : "ghost"} disabled={pending || order.status === s} onClick={() => quickStatus(s)}>
                {order.status === s && <Check className="size-3.5" />} {STATUS_LABEL[s]}
              </Button>
            ))}
          </div>
        )}

        <section className="glass rounded-2xl p-5">
          <h2 className="mb-4 text-[14px] font-semibold">Customer</h2>
          <div className="flex gap-2">
            <CustomerPicker customers={customers} value={customerId} onChange={setCustomerId} />
            <Button variant="secondary" onClick={() => setNewCustomer(true)} title="Add a new customer">
              <UserPlus className="size-4" /> New
            </Button>
          </div>
          {customer && (
            <p className="tabular mt-3 flex flex-wrap items-center gap-2 text-[12.5px] text-silver-dim">
              <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-medium", RANK_STYLE[calc.rank.id])}>{calc.rank.name}</span>
              {history.orders} prior completed order{history.orders === 1 ? "" : "s"} · {robux(history.spent)} spent · rank discount {calc.rank.discount}%
              {roleRank && <span className="text-silver"> · Discord role: {roleRank.name}</span>}
            </p>
          )}
        </section>

        <section className="glass rounded-2xl p-5">
          <h2 className="mb-4 text-[14px] font-semibold">Products</h2>
          {lines.length > 0 && (
            <ul className="mb-4 divide-y divide-white/[0.05] rounded-xl border border-white/[0.06]">
              {lines.map((l) => {
                const p = l.product_id ? pmap.get(l.product_id) : null;
                const name = l.custom_yen ? `Custom Yen — ${compactYen(l.custom_yen)}` : (l.snapshot?.name ?? p?.name ?? "Unknown product");
                const price = l.custom_yen ? (l.custom_price ?? 0) : (l.snapshot?.unit_price ?? p?.price ?? 0);
                const priceChanged = l.snapshot && p && p.price !== l.snapshot.unit_price;
                return (
                  <li key={l.key} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-medium">{name}</p>
                      <p className="tabular text-[12px] text-silver-dim">
                        {robux(price)} each
                        {priceChanged && <span className="ml-1.5 text-amber-200/80">(price at order time — now {robux(p!.price)})</span>}
                        {l.snapshot && !p && !l.snapshot.name.startsWith("Custom Yen") && <span className="ml-1.5 text-white/30">(product removed)</span>}
                        {l.custom_yen && <span className="ml-1.5 text-white/35">(agreed price)</span>}
                      </p>
                    </div>
                    <input
                      aria-label={`Quantity of ${name}`}
                      type="number"
                      min={1}
                      max={100000}
                      value={l.quantity}
                      onChange={(e) => setLines((ls) => ls.map((x) => (x.key === l.key ? { ...x, quantity: Math.max(1, Math.min(100000, Math.floor(Number(e.target.value) || 1))) } : x)))}
                      className="field tabular !w-20 text-center"
                    />
                    <span className="tabular w-24 text-right text-[13px] font-medium">{robux(price * l.quantity)}</span>
                    <button onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} className="rounded-lg p-1.5 text-silver-dim hover:bg-white/5 hover:text-red-300" aria-label={`Remove ${name}`}>
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="relative">
            <Plus className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/40" />
            <select aria-label="Add a product" className="field pl-9" value="" onChange={(e) => addLine(e.target.value)}>
              <option value="">Add a product…</option>
              {categories.map((c) => (
                <optgroup key={c.id} label={c.name}>
                  {products
                    .filter((p) => p.category_id === c.id)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {fmt(p.price)} R${p.stock_status === "in_stock" ? "" : ` (${p.stock_status.replace(/_/g, " ")})`}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </div>
          {yenScale.length > 0 && (
            <form
              className="mt-2 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const n = parseYen(customYen);
                if (n === null || n < YEN_MIN) return toast.error("Enter a Yen amount like 150k or 1.5m (minimum 1k)");
                const amt = snapYen(n);
                const price = customPrice.trim() === "" ? suggested : Math.round(Number(customPrice));
                if (price === null || !Number.isFinite(price) || price < 0) return toast.error("Enter the price agreed in the ticket");
                setLines((ls) => [...ls, { key: nextKey(), product_id: null, custom_yen: amt, custom_price: price, quantity: 1 }]);
                setCustomYen("");
                setCustomPrice("");
              }}
            >
              <input value={customYen} onChange={(e) => setCustomYen(e.target.value)} placeholder="Custom Yen, e.g. 150k" className="field" aria-label="Custom Yen amount" />
              <input
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value.replace(/[^\d]/g, ""))}
                inputMode="numeric"
                placeholder={suggested !== null ? `${suggested} R$ (suggested)` : "Agreed price R$"}
                className="field tabular !w-48"
                aria-label="Agreed price in Robux"
              />
              <Button type="submit" variant="secondary">
                Add Yen
              </Button>
            </form>
          )}
        </section>

        <section className="glass grid gap-4 rounded-2xl p-5 sm:grid-cols-2">
          <div>
            <Label>Payment method</Label>
            <Segmented
              value={payment}
              onChange={setPayment}
              options={[
                { value: "gamepass", label: "Gamepass" },
                { value: "plus", label: "Plus" },
                { value: "other", label: "Other" },
              ]}
            />
          </div>
          <div>
            <Label htmlFor="o-status">Status</Label>
            <select id="o-status" className="field" value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)}>
              {(["pending", "completed", "cancelled", "refunded"] as OrderStatus[]).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="o-when" hint="optional">Date</Label>
            <input
              id="o-when"
              type="datetime-local"
              className="field disabled:opacity-35"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
              disabled={dateUnknown}
              required={!dateUnknown}
            />
            <label className="mt-2 flex items-center gap-2 text-[12.5px] text-silver">
              <input type="checkbox" className="accent-[#e5162b]" checked={dateUnknown} onChange={(e) => setDateUnknown(e.target.checked)} />
              Don&apos;t know the date (older order)
            </label>
          </div>
          <div>
            <Label>Discount</Label>
            <div className="flex items-center gap-2">
              <Segmented
                size="sm"
                value={discountMode}
                onChange={setDiscountMode}
                options={[{ value: "auto", label: "Automatic" }, ...(order ? [{ value: "keep" as const, label: "Keep" }] : []), { value: "manual", label: "Manual" }]}
              />
              {discountMode === "manual" && (
                <div className="relative w-24">
                  <input aria-label="Manual discount percent" type="number" min={0} max={100} step={0.5} className="field tabular pr-7" value={manualPct} onChange={(e) => setManualPct(Math.min(100, Math.max(0, Number(e.target.value) || 0)))} />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-silver-dim">%</span>
                </div>
              )}
            </div>
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="o-notes" hint="staff only">Internal notes</Label>
            <textarea id="o-notes" rows={3} className="field resize-y" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ticket link, middleman, delivery details…" />
          </div>
        </section>
      </div>

      <aside className="lg:sticky lg:top-6 lg:self-start">
        <div className="glass-strong rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold">{order ? `Order #${order.order_number}` : "New order"}</h2>
            <StatusBadge status={status} />
          </div>
          <dl className="tabular mt-5 space-y-2 text-[13px]">
            <div className="flex justify-between">
              <dt className="text-silver-dim">Subtotal</dt>
              <dd>{robux(calc.subtotal)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-silver-dim">
                Discount <span className="text-white/35">({calc.discount_source === "none" ? "none" : `${calc.discount_source}, ${calc.discount_percent}%`})</span>
              </dt>
              <dd className={calc.discount_amount ? "text-crimson-bright" : ""}>−{robux(calc.discount_amount)}</dd>
            </div>
            {calc.discount_amount > 0 && (
              <p className="text-[11.5px] text-white/35">
                {fmt(calc.subtotal)} × {calc.discount_percent}% = {fmt((calc.subtotal * calc.discount_percent) / 100)} → rounded {fmt(calc.discount_amount)}
              </p>
            )}
            {calc.yen_total > 0 && (
              <div className="flex justify-between">
                <dt className="text-silver-dim">Yen delivered</dt>
                <dd>{compactYen(calc.yen_total)}</dd>
              </div>
            )}
            <div className="flex items-baseline justify-between border-t border-white/[0.07] pt-3">
              <dt className="font-medium">Final amount paid</dt>
              <dd className="display text-[26px] font-semibold">{robux(calc.total)}</dd>
            </div>
          </dl>
          {discountMode !== "auto" && autoCalc.discount_percent !== calc.discount_percent && (
            <p className="mt-3 rounded-lg bg-white/[0.03] px-3 py-2 text-[11.5px] leading-relaxed text-silver-dim">
              Automatic would apply {autoCalc.discount_percent}% ({autoCalc.discount_source}) → {robux(autoCalc.total)}.
            </p>
          )}
          <p className="mt-3 text-[11.5px] leading-relaxed text-silver-dim">Automatic: Plus (−30%) and the customer&apos;s rank discount stack. Only completed orders count towards rank and the leaderboard.</p>
          <Button className="mt-5 w-full" size="lg" onClick={submit} loading={pending} disabled={!customerId || !lines.length}>
            {order ? "Save changes" : "Create order"}
          </Button>
          {order && canDelete && (
            <Button variant="danger" className="mt-2 w-full" onClick={() => setConfirmDelete(true)}>
              Delete order
            </Button>
          )}
        </div>
      </aside>

      <CustomerDialog
        open={newCustomer}
        onClose={() => setNewCustomer(false)}
        onSaved={(c) => {
          setCustomers((cs) => [...cs, { id: c.id, roblox_username: c.roblox_username, completed_orders: 0, total_spent: 0 }]);
          setCustomerId(c.id);
        }}
      />
      {order && (
        <ConfirmDialog
          open={confirmDelete}
          onClose={() => setConfirmDelete(false)}
          title={`Delete order #${order.order_number}?`}
          body="The order and its items are removed permanently and the customer's totals and rank are recalculated. A record of the deletion stays in the activity log."
          requireText={`#${order.order_number}`}
          loading={deleting}
          onConfirm={async () => {
            setDeleting(true);
            const r = await run(() => deleteOrder(order.id), { refresh: false });
            setDeleting(false);
            if (r.ok) router.push("/admin/orders");
          }}
        />
      )}
    </div>
  );
}

function CustomerPicker({ customers, value, onChange }: { customers: CustomerOption[]; value: string; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const selected = customers.find((c) => c.id === value);
  const list = customers.filter((c) => c.roblox_username.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 50);

  const choose = (id: string) => {
    onChange(id);
    setOpen(false);
    setQ("");
  };

  return (
    <div className="relative flex-1">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          setTimeout(() => input.current?.focus(), 10);
        }}
        className="field flex items-center justify-between text-left"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className={selected ? "" : "text-white/35"}>{selected?.roblox_username ?? "Choose a customer…"}</span>
        <ChevronsUpDown className="size-4 text-silver-dim" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="glass-strong absolute z-20 mt-1.5 w-full overflow-hidden rounded-xl">
            <input
              ref={input}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setHi(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") setHi((h) => Math.min(list.length - 1, h + 1));
                else if (e.key === "ArrowUp") setHi((h) => Math.max(0, h - 1));
                else if (e.key === "Enter") {
                  e.preventDefault();
                  if (list[hi]) choose(list[hi].id);
                } else if (e.key === "Escape") setOpen(false);
              }}
              placeholder="Search Roblox username…"
              className="w-full border-b border-white/[0.06] bg-transparent px-3 py-2.5 text-[13px] outline-none"
            />
            <ul role="listbox" className="max-h-64 overflow-y-auto py-1">
              {list.map((c, i) => (
                <li key={c.id} role="option" aria-selected={c.id === value}>
                  <button type="button" onMouseEnter={() => setHi(i)} onClick={() => choose(c.id)} className={cn("flex w-full items-center justify-between px-3 py-2 text-left text-[13px]", i === hi && "bg-white/[0.06]")}>
                    <span>{c.roblox_username}</span>
                    <span className="tabular text-[11.5px] text-silver-dim">
                      {c.completed_orders} orders · {fmt(c.total_spent)} R$
                    </span>
                  </button>
                </li>
              ))}
              {!list.length && <li className="px-3 py-3 text-[13px] text-silver-dim">No customers match. Use “New” to add one.</li>}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
