"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { action } from "@/lib/action";
import { logActivity } from "@/lib/audit";
import { requireAction, type AdminSession } from "@/lib/auth";
import { calculateOrder, type CalcLine, type DiscountMode } from "@/lib/order-calc";
import { rankFor } from "@/lib/ranks";
import { discordRank } from "@/lib/viewer";
import { createServiceClient } from "@/lib/supabase/admin";
import type { Order, OrderItem, OrderStatus } from "@/lib/types";
import { compactYen } from "@/lib/format";
import { YEN_MAX, YEN_MIN, YEN_STEP } from "@/lib/yen";

const uuid = z.string().uuid();
const STATUSES = ["pending", "completed", "cancelled", "refunded"] as const;

const OrderInput = z.object({
  id: uuid.optional(),
  customer_id: z.string().uuid("Choose a customer"),
  status: z.enum(STATUSES),
  payment_method: z.enum(["gamepass", "plus", "other"]),
  transaction_at: z.string().datetime({ offset: true, message: "Enter a valid transaction date" }).nullable(), // null = date unknown
  notes: z.string().max(4000).default(""),
  items: z
    .array(
      z.object({
        product_id: uuid.nullable(),
        existing_item_id: uuid.optional(),
        custom_yen: z.number().int().min(YEN_MIN, "Custom Yen must be at least 1,000").max(YEN_MAX).multipleOf(YEN_STEP).optional(),
        custom_price: z.number().int().min(0, "Price can't be negative").max(10_000_000).optional(),
        quantity: z.number().int().min(1, "Quantity must be at least 1").max(100000),
      }),
    )
    .min(1, "Add at least one product")
    .max(50),
  discount: z.discriminatedUnion("mode", [
    z.object({ mode: z.literal("auto") }),
    z.object({ mode: z.literal("keep") }),
    z.object({ mode: z.literal("manual"), percent: z.number().min(0).max(100) }),
  ]),
});
export type OrderInput = z.infer<typeof OrderInput>;

async function customerHistory(customerId: string, excludeOrderId?: string) {
  let q = createServiceClient().from("orders").select("total").eq("customer_id", customerId).eq("status", "completed");
  if (excludeOrderId) q = q.neq("id", excludeOrderId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return { orders: data.length, spent: data.reduce((s, o) => s + Number(o.total), 0) };
}

async function logRankChange(admin: AdminSession, customerId: string, before: { orders: number; spent: number }) {
  const after = await customerHistory(customerId);
  const a = rankFor(before.orders, before.spent);
  const b = rankFor(after.orders, after.spent);
  if (a.id === b.id) return;
  const { data: c } = await createServiceClient().from("customers").select("roblox_username").eq("id", customerId).single();
  await logActivity(admin, {
    action: "customer.rank_changed",
    entityType: "customer",
    entityId: customerId,
    entityLabel: c?.roblox_username,
    before: { rank: a.name, completed_orders: before.orders, total_spent: before.spent },
    after: { rank: b.name, completed_orders: after.orders, total_spent: after.spent },
  });
}

const summary = (o: Partial<Order>, items: { product_name: string; quantity: number }[]) => ({
  status: o.status,
  payment_method: o.payment_method,
  subtotal: o.subtotal,
  discount: `${o.discount_percent}% (${o.discount_source})`,
  total: o.total,
  items: items.map((i) => `${i.product_name} × ${i.quantity}`).join(", "),
  transaction_at: o.transaction_at ?? "unknown",
});

export async function saveOrder(raw: OrderInput) {
  return action<{ id: string; order_number: number }>(async () => {
    const admin = await requireAction("orders.manage");
    const input = OrderInput.parse(raw);
    const db = createServiceClient();

    const { data: customer } = await db.from("customers").select("id, roblox_username").eq("id", input.customer_id).maybeSingle();
    if (!customer) return { ok: false, error: "That customer no longer exists." };

    let existing: (Order & { items: OrderItem[] }) | null = null;
    if (input.id) {
      const r = await db.from("orders").select("*, items:order_items(*)").eq("id", input.id).maybeSingle();
      if (!r.data) return { ok: false, error: "Order not found — it may have been deleted." };
      existing = r.data as Order & { items: OrderItem[] };
    }

    // Resolve line snapshots. Existing lines keep their original price; new lines use the current product price.
    const productIds = input.items.filter((i) => !i.existing_item_id && !i.custom_yen && i.product_id).map((i) => i.product_id!) as string[];
    const { data: products } = productIds.length
      ? await db.from("products").select("id, name, price, yen_amount, stock_status, category:categories(name)").in("id", productIds)
      : { data: [] as never[] };
    const pmap = new Map((products ?? []).map((p) => [p.id, p]));

    const lines: CalcLine[] = [];
    for (const it of input.items) {
      if (it.existing_item_id) {
        const ex = existing?.items.find((x) => x.id === it.existing_item_id);
        if (!ex) return { ok: false, error: "An order line changed while you were editing. Reload and try again." };
        lines.push({ product_id: ex.product_id, product_name: ex.product_name, category_name: ex.category_name, unit_price: ex.unit_price, quantity: it.quantity, yen_amount: ex.yen_amount });
        continue;
      }
      if (it.custom_yen) {
        if (it.custom_price === undefined) return { ok: false, error: "Enter the agreed price for the custom Yen line." };
        // Custom Yen is agreed in the ticket, so staff enter the price.
        lines.push({ product_id: null, product_name: `Custom Yen — ${compactYen(it.custom_yen)}`, category_name: "Yen", unit_price: it.custom_price, quantity: it.quantity, yen_amount: it.custom_yen });
        continue;
      }
      const p = it.product_id ? pmap.get(it.product_id) : null;
      if (!p) return { ok: false, error: "One of the selected products no longer exists." };
      const cat = (p as unknown as { category: { name: string } | null }).category;
      lines.push({ product_id: p.id, product_name: p.name, category_name: cat?.name ?? "", unit_price: p.price, quantity: it.quantity, yen_amount: Number(p.yen_amount) });
    }

    let discount: DiscountMode;
    if (input.discount.mode === "manual") discount = { mode: "manual", percent: input.discount.percent };
    else if (input.discount.mode === "keep" && existing) discount = { mode: "keep", percent: Number(existing.discount_percent), source: existing.discount_source };
    else discount = { mode: "auto" };

    const history = await customerHistory(input.customer_id, input.id);
    const { data: cust } = await db.from("customers").select("discord_id").eq("id", input.customer_id).single();
    const roleRank = discount.mode === "auto" ? await discordRank(cust?.discord_id ?? null, true) : null;
    const calc = calculateOrder(lines, input.payment_method, history, discount, roleRank);

    const payload = {
      customer_id: input.customer_id,
      status: input.status,
      payment_method: input.payment_method,
      subtotal: calc.subtotal,
      discount_percent: calc.discount_percent,
      discount_source: calc.discount_source,
      discount_amount: calc.discount_amount,
      total: calc.total,
      yen_total: calc.yen_total,
      notes: input.notes.trim(),
      transaction_at: input.transaction_at,
      created_by: admin.discordId,
    };

    const beforeHistory = existing && existing.customer_id !== input.customer_id ? await customerHistory(existing.customer_id) : null;
    const rankBefore = await customerHistory(input.customer_id);

    const { data: id, error } = await db.rpc("admin_save_order", { p_order_id: input.id ?? null, p_order: payload, p_items: calc.lines });
    if (error) throw new Error(error.message);
    const { data: saved } = await db.from("orders").select("order_number").eq("id", id).single();
    const label = `#${saved?.order_number} · ${customer.roblox_username}`;

    if (!existing) {
      await logActivity(admin, { action: "order.created", entityType: "order", entityId: id, entityLabel: label, after: summary(payload, calc.lines) });
      if (input.status !== "pending") await logActivity(admin, { action: `order.${input.status}`, entityType: "order", entityId: id, entityLabel: label, after: { status: input.status } });
    } else {
      const before = summary(existing, existing.items);
      const after = summary({ ...payload }, calc.lines);
      if (existing.customer_id !== input.customer_id) (after as Record<string, unknown>).customer = customer.roblox_username;
      await logActivity(admin, { action: "order.updated", entityType: "order", entityId: id, entityLabel: label, before, after });
      if (existing.status !== input.status)
        await logActivity(admin, { action: `order.${input.status}`, entityType: "order", entityId: id, entityLabel: label, before: { status: existing.status }, after: { status: input.status } });
    }

    await logRankChange(admin, input.customer_id, rankBefore);
    if (beforeHistory && existing) await logRankChange(admin, existing.customer_id, beforeHistory);

    revalidatePath("/", "layout");
    return { ok: true, data: { id, order_number: saved?.order_number ?? 0 }, message: existing ? `Order ${label} saved` : `Order ${label} created` };
  });
}

export async function setOrderStatus(id: string, status: OrderStatus) {
  return action(async () => {
    const admin = await requireAction("orders.manage");
    uuid.parse(id);
    z.enum(STATUSES).parse(status);
    const db = createServiceClient();
    const { data: o } = await db.from("orders").select("status, customer_id, order_number, customer:customers(roblox_username)").eq("id", id).maybeSingle();
    if (!o) return { ok: false, error: "Order not found." };
    if (o.status === status) return { ok: true };
    const before = await customerHistory(o.customer_id);
    const { error } = await db.from("orders").update({ status }).eq("id", id);
    if (error) throw new Error(error.message);
    const name = (o as unknown as { customer: { roblox_username: string } | null }).customer?.roblox_username;
    await logActivity(admin, { action: `order.${status}`, entityType: "order", entityId: id, entityLabel: `#${o.order_number} · ${name}`, before: { status: o.status }, after: { status } });
    await logRankChange(admin, o.customer_id, before);
    revalidatePath("/", "layout");
    return { ok: true, message: `Order #${o.order_number} marked ${status}` };
  });
}

export async function deleteOrder(id: string) {
  return action(async () => {
    const admin = await requireAction("orders.delete");
    uuid.parse(id);
    const db = createServiceClient();
    const { data: o } = await db.from("orders").select("*, items:order_items(*), customer:customers(roblox_username)").eq("id", id).maybeSingle();
    if (!o) return { ok: false, error: "Order not found." };
    const before = await customerHistory(o.customer_id);
    const { error } = await db.from("orders").delete().eq("id", id);
    if (error) throw new Error(error.message);
    await logActivity(admin, {
      action: "order.deleted",
      entityType: "order",
      entityId: id,
      entityLabel: `#${o.order_number} · ${o.customer?.roblox_username}`,
      before: { ...summary(o, o.items), customer: o.customer?.roblox_username, notes: o.notes },
    });
    await logRankChange(admin, o.customer_id, before);
    revalidatePath("/", "layout");
    return { ok: true, message: `Order #${o.order_number} deleted` };
  });
}

export async function previewHistory(customerId: string, excludeOrderId?: string) {
  return action<{ orders: number; spent: number }>(async () => {
    await requireAction("orders.manage");
    uuid.parse(customerId);
    return { ok: true, data: await customerHistory(customerId, excludeOrderId) };
  });
}

/** Rank granted by the customer's Discord roles (for the order form preview). */
export async function customerRoleRank(customerId: string) {
  return action<{ id: string; name: string; discount: number } | null>(async () => {
    await requireAction("orders.manage");
    uuid.parse(customerId);
    const { data } = await createServiceClient().from("customers").select("discord_id").eq("id", customerId).maybeSingle();
    const r = await discordRank(data?.discord_id ?? null, true);
    return { ok: true, data: r ? { id: r.id, name: r.name, discount: r.discount } : null };
  });
}
