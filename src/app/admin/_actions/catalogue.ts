"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { action } from "@/lib/action";
import { diff, logActivity } from "@/lib/audit";
import { requireAction } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/admin";

const empty = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

const ProductInput = z.object({
  category_id: z.string().uuid("Choose a category"),
  group_name: z.preprocess(empty, z.string().trim().max(60).nullable()),
  name: z.string().trim().min(1, "Name is required").max(80),
  description: z.string().trim().max(500).default(""),
  price: z.coerce.number().int("Price must be a whole number of Robux").min(0).max(10_000_000),
  bundle_size: z.coerce.number().int().min(1).max(1_000_000).default(1),
  yen_amount: z.coerce.number().int().min(0).default(0),
  image_url: z.preprocess(empty, z.string().url().nullable()),
  gamepass_url: z.preprocess(
    empty,
    z
      .string()
      .trim()
      .regex(/^https:\/\/(www\.)?roblox\.com\//i, "Gamepass links must start with https://www.roblox.com/")
      .nullable(),
  ),
  stock_status: z.enum(["in_stock", "low_stock", "out_of_stock", "unavailable"]),
  featured: z.boolean().default(false),
  sort_order: z.coerce.number().int().default(0),
});
export type ProductInput = z.input<typeof ProductInput>;

export async function saveProduct(id: string | null, raw: ProductInput) {
  return action(async () => {
    const admin = await requireAction("products.manage");
    const input = ProductInput.parse(raw);
    const db = createServiceClient();
    if (!id) {
      const { data, error } = await db.from("products").insert(input).select("id").single();
      if (error) throw new Error(error.message);
      await logActivity(admin, { action: "product.created", entityType: "product", entityId: data.id, entityLabel: input.name, after: input });
    } else {
      z.string().uuid().parse(id);
      const { data: before } = await db.from("products").select("*").eq("id", id).maybeSingle();
      if (!before) return { ok: false, error: "Product not found." };
      const d = diff(before, input);
      if (!d.changed) return { ok: true, message: "No changes" };
      const { error } = await db.from("products").update(input).eq("id", id);
      if (error) throw new Error(error.message);
      if ("price" in d.after)
        await logActivity(admin, { action: "product.price_changed", entityType: "product", entityId: id, entityLabel: input.name, before: { price: before.price }, after: { price: input.price } });
      if ("stock_status" in d.after)
        await logActivity(admin, { action: "product.stock_changed", entityType: "product", entityId: id, entityLabel: input.name, before: { stock_status: before.stock_status }, after: { stock_status: input.stock_status } });
      const rest = Object.keys(d.after).filter((k) => k !== "price" && k !== "stock_status");
      if (rest.length)
        await logActivity(admin, {
          action: "product.updated",
          entityType: "product",
          entityId: id,
          entityLabel: input.name,
          before: Object.fromEntries(rest.map((k) => [k, d.before[k]])),
          after: Object.fromEntries(rest.map((k) => [k, d.after[k]])),
        });
    }
    revalidatePath("/", "layout");
    return { ok: true, message: id ? "Product saved" : `${input.name} added` };
  });
}

/** Quick stock toggle from the products table. */
export async function setStock(id: string, stock_status: "in_stock" | "low_stock" | "out_of_stock" | "unavailable") {
  return action(async () => {
    const admin = await requireAction("products.manage");
    const db = createServiceClient();
    const { data: before } = await db.from("products").select("name, stock_status").eq("id", z.string().uuid().parse(id)).maybeSingle();
    if (!before) return { ok: false, error: "Product not found." };
    const { error } = await db.from("products").update({ stock_status }).eq("id", id);
    if (error) throw new Error(error.message);
    await logActivity(admin, { action: "product.stock_changed", entityType: "product", entityId: id, entityLabel: before.name, before: { stock_status: before.stock_status }, after: { stock_status } });
    revalidatePath("/", "layout");
    return { ok: true, message: `${before.name} updated` };
  });
}

export async function deleteProduct(id: string) {
  return action(async () => {
    const admin = await requireAction("products.manage");
    const db = createServiceClient();
    const { data: before } = await db.from("products").select("*").eq("id", z.string().uuid().parse(id)).maybeSingle();
    if (!before) return { ok: false, error: "Product not found." };
    const { error } = await db.from("products").delete().eq("id", id);
    if (error) throw new Error(error.message);
    await logActivity(admin, { action: "product.deleted", entityType: "product", entityId: id, entityLabel: before.name, before });
    revalidatePath("/", "layout");
    return { ok: true, message: `${before.name} removed — past orders keep their record` };
  });
}

const CategoryInput = z.object({
  name: z.string().trim().min(1, "Name is required").max(60),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug: lowercase letters, numbers and dashes"),
  description: z.string().trim().max(300).default(""),
  sort_order: z.coerce.number().int().default(0),
});
export type CategoryInput = z.input<typeof CategoryInput>;

export async function saveCategory(id: string | null, raw: CategoryInput) {
  return action(async () => {
    const admin = await requireAction("products.manage");
    const input = CategoryInput.parse(raw);
    const db = createServiceClient();
    if (!id) {
      const { data, error } = await db.from("categories").insert(input).select("id").single();
      if (error) throw new Error(error.message);
      await logActivity(admin, { action: "category.created", entityType: "category", entityId: data.id, entityLabel: input.name, after: input });
    } else {
      const { data: before } = await db.from("categories").select("*").eq("id", z.string().uuid().parse(id)).maybeSingle();
      if (!before) return { ok: false, error: "Category not found." };
      const d = diff(before, input);
      if (!d.changed) return { ok: true, message: "No changes" };
      const { error } = await db.from("categories").update(input).eq("id", id);
      if (error) throw new Error(error.message);
      await logActivity(admin, { action: "category.updated", entityType: "category", entityId: id, entityLabel: input.name, before: d.before, after: d.after });
    }
    revalidatePath("/", "layout");
    return { ok: true, message: "Category saved" };
  });
}

export async function deleteCategory(id: string) {
  return action(async () => {
    const admin = await requireAction("products.manage");
    const db = createServiceClient();
    const { data: before } = await db.from("categories").select("*").eq("id", z.string().uuid().parse(id)).maybeSingle();
    if (!before) return { ok: false, error: "Category not found." };
    const { count } = await db.from("products").select("id", { count: "exact", head: true }).eq("category_id", id);
    if (count) return { ok: false, error: `Move or remove its ${count} product${count === 1 ? "" : "s"} first.` };
    const { error } = await db.from("categories").delete().eq("id", id);
    if (error) throw new Error(error.message);
    await logActivity(admin, { action: "category.deleted", entityType: "category", entityId: id, entityLabel: before.name, before });
    revalidatePath("/", "layout");
    return { ok: true, message: `${before.name} deleted` };
  });
}

const IMAGE_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };

export async function uploadImage(form: FormData) {
  return action<{ url: string }>(async () => {
    const kind = form.get("kind") === "staff" ? "staff" : "products";
    await requireAction(kind === "staff" ? "staff.manage" : "products.manage");
    const file = form.get("file");
    if (!(file instanceof File)) return { ok: false, error: "No file received." };
    const ext = IMAGE_TYPES[file.type];
    if (!ext) return { ok: false, error: "Use a PNG, JPG, WebP or GIF image." };
    if (file.size > 4 * 1024 * 1024) return { ok: false, error: "Images must be 4 MB or smaller." };
    const path = `${kind}/${crypto.randomUUID()}.${ext}`;
    const db = createServiceClient();
    const { error } = await db.storage.from("media").upload(path, file, { contentType: file.type, upsert: false, cacheControl: "31536000" });
    if (error) throw new Error(error.message);
    const { data } = db.storage.from("media").getPublicUrl(path);
    return { ok: true, data: { url: data.publicUrl } };
  });
}
