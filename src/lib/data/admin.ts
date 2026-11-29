import "server-only";
import { createServiceClient } from "../supabase/admin";
import type { ActivityLog, AdminUser, Category, CustomerStats, Order, OrderItem, Product, StaffMember, Testimonial } from "../types";

const db = () => createServiceClient();

function must<T>(r: { data: T | null; error: { message: string } | null }, fallback: T): T {
  if (r.error) throw new Error(r.error.message);
  return r.data ?? fallback;
}

export type OrderRow = Order & { customer: { id: string; roblox_username: string } | null; items: Pick<OrderItem, "product_name" | "quantity">[] };

export async function listOrders(f: { status?: string; q?: string; payment?: string; customerId?: string; limit?: number } = {}) {
  let query = db()
    .from("orders")
    .select("*, customer:customers(id, roblox_username), items:order_items(product_name, quantity)")
    .order("transaction_at", { ascending: false, nullsFirst: false })
    .order("order_number", { ascending: false })
    .limit(f.limit ?? 500);
  if (f.status && f.status !== "all") query = query.eq("status", f.status);
  if (f.payment && f.payment !== "all") query = query.eq("payment_method", f.payment);
  if (f.customerId) query = query.eq("customer_id", f.customerId);
  const rows = must(await query, []) as unknown as OrderRow[];
  const q = f.q?.trim().toLowerCase().replace(/^#/, "");
  if (!q) return rows;
  return rows.filter(
    (o) =>
      String(o.order_number).includes(q) ||
      o.customer?.roblox_username.toLowerCase().includes(q) ||
      o.items.some((i) => i.product_name.toLowerCase().includes(q)) ||
      o.notes.toLowerCase().includes(q),
  );
}

export async function getOrder(id: string) {
  const r = await db().from("orders").select("*, items:order_items(*)").eq("id", id).maybeSingle();
  return must(r, null) as (Order & { items: OrderItem[] }) | null;
}

export async function listCustomers() {
  return must(await db().from("customer_stats").select("*").order("total_spent", { ascending: false }), [] as CustomerStats[]);
}

export async function getCustomer(id: string) {
  return must(await db().from("customer_stats").select("*").eq("id", id).maybeSingle(), null) as CustomerStats | null;
}

export async function listCatalogue() {
  const [c, p] = await Promise.all([db().from("categories").select("*").order("sort_order"), db().from("products").select("*").order("sort_order")]);
  return { categories: must(c, [] as Category[]), products: must(p, [] as Product[]) };
}

export async function listStaff() {
  return must(await db().from("staff_members").select("*").order("is_owner", { ascending: false }).order("sort_order"), [] as StaffMember[]);
}

export async function listTestimonials() {
  return must(await db().from("testimonials").select("*").order("created_at", { ascending: false }), [] as Testimonial[]);
}

export async function listAdmins() {
  return must(await db().from("admin_users").select("*").order("created_at"), [] as AdminUser[]);
}

export async function listLogs(f: { q?: string; entity?: string; action?: string; actor?: string; page?: number; entityId?: string; pageSize?: number }) {
  const size = f.pageSize ?? 50;
  const page = Math.max(1, f.page ?? 1);
  let query = db()
    .from("activity_logs")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * size, page * size - 1);
  if (f.entity && f.entity !== "all") query = query.eq("entity_type", f.entity);
  if (f.action && f.action !== "all") query = query.like("action", `${f.action}%`);
  if (f.actor) query = query.eq("actor_discord_id", f.actor);
  if (f.entityId) query = query.eq("entity_id", f.entityId);
  if (f.q?.trim()) {
    const term = f.q.trim().replace(/[%,()]/g, " ");
    query = query.or(`action.ilike.%${term}%,entity_label.ilike.%${term}%,actor_name.ilike.%${term}%`);
  }
  const r = await query;
  if (r.error) throw new Error(r.error.message);
  return { rows: (r.data ?? []) as ActivityLog[], total: r.count ?? 0, page, size };
}

export async function logActors() {
  const r = await db().from("activity_logs").select("actor_discord_id, actor_name").not("actor_discord_id", "is", null).order("created_at", { ascending: false }).limit(1000);
  const seen = new Map<string, string>();
  for (const row of r.data ?? []) if (row.actor_discord_id && !seen.has(row.actor_discord_id)) seen.set(row.actor_discord_id, row.actor_name ?? row.actor_discord_id);
  return [...seen].map(([id, name]) => ({ id, name }));
}

/* ------------------------------ overview ------------------------------ */

export async function overview() {
  const client = db();
  const [completed, pending, customers, items] = await Promise.all([
    client.from("orders").select("total, yen_total", { count: "exact" }).eq("status", "completed"),
    client.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending"),
    client.from("customers").select("id", { count: "exact", head: true }),
    client.from("order_items").select("product_name, quantity, line_total, orders!inner(status)").eq("orders.status", "completed"),
  ]);
  for (const r of [completed, pending, customers, items]) if (r.error) throw new Error(r.error.message);

  const revenue = (completed.data ?? []).reduce((s, o) => s + Number(o.total), 0);
  const yen = (completed.data ?? []).reduce((s, o) => s + Number(o.yen_total), 0);

  const pop = new Map<string, { name: string; quantity: number; revenue: number; orders: number }>();
  for (const i of (items.data ?? []) as { product_name: string; quantity: number; line_total: number }[]) {
    const e = pop.get(i.product_name) ?? { name: i.product_name, quantity: 0, revenue: 0, orders: 0 };
    e.quantity += i.quantity;
    e.revenue += i.line_total;
    e.orders += 1;
    pop.set(i.product_name, e);
  }
  return {
    revenue,
    yen,
    completedOrders: completed.count ?? 0,
    pendingOrders: pending.count ?? 0,
    customers: customers.count ?? 0,
    popular: [...pop.values()].sort((a, b) => b.orders - a.orders || b.revenue - a.revenue).slice(0, 6),
  };
}

export type Range = "7d" | "30d" | "90d" | "12m" | "all";

export async function revenueSeries(range: Range) {
  // All bucketing is done in UTC so results are stable regardless of server timezone.
  const now = new Date();
  const since = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  if (range === "7d") since.setUTCDate(since.getUTCDate() - 6);
  else if (range === "30d") since.setUTCDate(since.getUTCDate() - 29);
  else if (range === "90d") since.setUTCDate(since.getUTCDate() - 89);
  else if (range === "12m") since.setUTCMonth(since.getUTCMonth() - 11, 1);

  // Orders with an unknown date count in totals but can't be placed on the chart.
  let q = db().from("orders").select("total, yen_total, transaction_at").eq("status", "completed").not("transaction_at", "is", null).order("transaction_at");
  if (range !== "all") q = q.gte("transaction_at", since.toISOString());
  const rows = must(await q, [] as { total: number; yen_total: number; transaction_at: string }[]);

  const monthly = range === "12m" || range === "all";
  const keyOf = (d: Date) => (monthly ? d.toISOString().slice(0, 7) : d.toISOString().slice(0, 10));
  const buckets = new Map<string, { revenue: number; orders: number; yen: number }>();

  // Pre-fill empty buckets so the chart has a continuous axis.
  const first = range === "all" ? (rows[0] ? new Date(rows[0].transaction_at) : now) : since;
  const cursor = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), monthly ? 1 : first.getUTCDate()));
  while (cursor <= now) {
    buckets.set(keyOf(cursor), { revenue: 0, orders: 0, yen: 0 });
    if (monthly) cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    else cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  for (const r of rows) {
    const k = keyOf(new Date(r.transaction_at));
    const b = buckets.get(k) ?? { revenue: 0, orders: 0, yen: 0 };
    b.revenue += Number(r.total);
    b.orders += 1;
    b.yen += Number(r.yen_total);
    buckets.set(k, b);
  }
  return [...buckets].map(([key, v]) => ({ key, ...v }));
}
