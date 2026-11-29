"use client";
import { Boxes, FolderPlus, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { deleteCategory, deleteProduct, saveCategory, saveProduct, setStock, type CategoryInput, type ProductInput } from "@/app/admin/_actions/catalogue";
import { STOCK_LABEL } from "@/lib/catalogue";
import { compactYen, fmt } from "@/lib/format";
import { premiumPrice } from "@/lib/pricing";
import type { Category, Product, StockStatus } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { Button } from "../ui/button";
import { ConfirmDialog, Dialog } from "../ui/dialog";
import { Badge, EmptyState, Label } from "../ui/primitives";
import { ImageUpload } from "./image-upload";

const STOCKS: StockStatus[] = ["in_stock", "low_stock", "out_of_stock", "unavailable"];

export function ProductsManager({ categories, products }: { categories: Category[]; products: Product[] }) {
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [newIn, setNewIn] = useState<string | undefined>();
  const [cat, setCat] = useState<Category | "new" | null>(null);
  const [del, setDel] = useState<{ kind: "product"; p: Product } | { kind: "category"; c: Category } | null>(null);
  const { run, pending } = useAction();

  return (
    <>
      <div className="mb-5 flex flex-wrap gap-2">
        <Button
          onClick={() => {
            setNewIn(undefined);
            setEditing("new");
          }}
          disabled={!categories.length}
        >
          <Plus className="size-4" /> Add product
        </Button>
        <Button variant="secondary" onClick={() => setCat("new")}>
          <FolderPlus className="size-4" /> New category
        </Button>
      </div>

      {!categories.length && <EmptyState icon={<Boxes className="size-6" />} title="No categories" body="Create a category first, then add products to it." />}

      <div className="space-y-4">
        {categories.map((c) => {
          const list = products.filter((p) => p.category_id === c.id);
          return (
            <section key={c.id} className="glass overflow-hidden rounded-2xl">
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.05] px-5 py-3">
                <div>
                  <h2 className="text-[14px] font-semibold">
                    {c.name} <span className="ml-1 font-normal text-silver-dim">{list.length}</span>
                  </h2>
                  {c.slug === "yen" ? (
                    <p className="text-[12px] text-silver-dim">Set amounts for the Yen calculator. Custom amounts are priced on a sliding scale between these — set &ldquo;Yen delivered&rdquo; on each.</p>
                  ) : (
                    c.description && <p className="text-[12px] text-silver-dim">{c.description}</p>
                  )}
                </div>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setNewIn(c.id);
                      setEditing("new");
                    }}
                  >
                    <Plus className="size-3.5" /> Product
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setCat(c)} aria-label={`Edit ${c.name}`}>
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setDel({ kind: "category", c })} aria-label={`Delete ${c.name}`}>
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </header>
              {list.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-[13px]">
                    <tbody className="divide-y divide-white/[0.04]">
                      {list.map((p) => (
                        <tr key={p.id} className="hover:bg-white/[0.02]">
                          <td className="px-5 py-2.5">
                            <div className="flex items-center gap-2">
                              {p.image_url && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={p.image_url} alt="" className="size-7 rounded-md object-cover" />
                              )}
                              <span className="font-medium">{p.name}</span>
                              {p.featured && <Sparkles className="size-3.5 text-crimson" aria-label="Featured" />}
                              {p.gamepass_url && (
                                <a href={p.gamepass_url} target="_blank" rel="noopener noreferrer" className="rounded-md border border-white/10 px-1.5 py-0.5 text-[10.5px] text-silver-dim hover:text-paper">
                                  Gamepass
                                </a>
                              )}
                            </div>
                            {p.group_name && <span className="text-[11.5px] text-silver-dim">Group: {p.group_name}</span>}
                          </td>
                          <td className="tabular px-3 py-2.5 text-right font-semibold">{fmt(p.price)} R$</td>
                          <td className="tabular px-3 py-2.5 text-right text-[12px] text-silver-dim">{fmt(premiumPrice(p.price))} Premium</td>
                          <td className="tabular px-3 py-2.5 text-right text-[12px] text-silver-dim">{p.yen_amount ? compactYen(p.yen_amount) : p.bundle_size > 1 ? `×${fmt(p.bundle_size)}` : ""}</td>
                          <td className="px-3 py-2.5">
                            <select
                              aria-label={`Stock for ${p.name}`}
                              value={p.stock_status}
                              disabled={pending}
                              onChange={(e) => run(() => setStock(p.id, e.target.value as StockStatus))}
                              className="field !w-36 !py-1.5 text-[12px]"
                            >
                              {STOCKS.map((s) => (
                                <option key={s} value={s}>
                                  {STOCK_LABEL[s].label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5 text-right">
                            <Button size="sm" variant="ghost" onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`}>
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setDel({ kind: "product", p })} aria-label={`Remove ${p.name}`}>
                              <Trash2 className="size-3.5" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="px-5 py-5 text-[13px] text-silver-dim">No products in this category.</p>
              )}
            </section>
          );
        })}
      </div>

      <ProductDialog product={editing} categories={categories} defaultCategory={newIn} onClose={() => setEditing(null)} />
      <CategoryDialog category={cat} onClose={() => setCat(null)} />
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        loading={pending}
        title={del?.kind === "product" ? `Remove ${del.p.name}?` : `Delete ${del?.kind === "category" ? del.c.name : ""}?`}
        body={
          del?.kind === "product"
            ? "It disappears from the marketplace immediately. Past orders keep their own copy of the name and price. Prefer “Unavailable” if you may sell it again."
            : "Only empty categories can be deleted."
        }
        confirmLabel={del?.kind === "product" ? "Remove product" : "Delete category"}
        onConfirm={async () => {
          if (!del) return;
          const r = await run(() => (del.kind === "product" ? deleteProduct(del.p.id) : deleteCategory(del.c.id)));
          if (r.ok) setDel(null);
        }}
      />
    </>
  );
}

function ProductDialog({ product, categories, defaultCategory, onClose }: { product: Product | "new" | null; categories: Category[]; defaultCategory?: string; onClose: () => void }) {
  const isNew = product === "new";
  const p = product && product !== "new" ? product : null;
  const [f, setF] = useState<ProductInput>({ category_id: "", name: "", price: 0, stock_status: "in_stock" });
  const { run, pending } = useAction();

  useEffect(() => {
    if (!product) return;
    setF(
      p
        ? {
            category_id: p.category_id,
            group_name: p.group_name ?? "",
            name: p.name,
            description: p.description,
            price: p.price,
            bundle_size: p.bundle_size,
            yen_amount: p.yen_amount,
            image_url: p.image_url ?? "",
            gamepass_url: p.gamepass_url ?? "",
            stock_status: p.stock_status,
            featured: p.featured,
            sort_order: p.sort_order,
          }
        : { category_id: defaultCategory ?? categories[0]?.id ?? "", group_name: "", name: "", description: "", price: 0, bundle_size: 1, yen_amount: 0, image_url: "", gamepass_url: "", stock_status: "in_stock", featured: false, sort_order: 0 },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product]);

  const set = <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => setF((x) => ({ ...x, [k]: v }));
  const price = Number(f.price) || 0;

  return (
    <Dialog
      open={!!product}
      onClose={onClose}
      size="lg"
      title={isNew ? "Add product" : `Edit ${p?.name}`}
      description="Changes go live on the marketplace immediately."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="product-form" loading={pending}>
            {isNew ? "Add product" : "Save product"}
          </Button>
        </>
      }
    >
      <form
        id="product-form"
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await run(() => saveProduct(p?.id ?? null, f));
          if (r.ok) onClose();
        }}
      >
        <div>
          <Label htmlFor="p-name">Name</Label>
          <input id="p-name" required className="field" value={String(f.name)} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Release Crate ×10" />
        </div>
        <div>
          <Label htmlFor="p-cat">Category</Label>
          <select id="p-cat" required className="field" value={String(f.category_id)} onChange={(e) => set("category_id", e.target.value)}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="p-price" hint="Gamepass price, incl. 30% fee">Price (R$)</Label>
          <input id="p-price" required type="number" min={0} step={1} className="field tabular" value={String(f.price)} onChange={(e) => set("price", Number(e.target.value))} />
          <p className="tabular mt-1 text-[11.5px] text-silver-dim">
            Premium: {fmt(price)} − 30% = {fmt(premiumPrice(price))} R$
          </p>
        </div>
        <div>
          <Label htmlFor="p-stock">Availability</Label>
          <select id="p-stock" className="field" value={String(f.stock_status)} onChange={(e) => set("stock_status", e.target.value as StockStatus)}>
            {STOCKS.map((s) => (
              <option key={s} value={s}>
                {STOCK_LABEL[s].label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="p-group" hint="optional">Card group</Label>
          <input id="p-group" className="field" value={String(f.group_name ?? "")} onChange={(e) => set("group_name", e.target.value)} placeholder="e.g. Release Crate" />
          <p className="mt-1 text-[11.5px] text-silver-dim">Products with the same group show as one card with tiers.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="p-bundle">Units / purchase</Label>
            <input id="p-bundle" type="number" min={1} className="field tabular" value={String(f.bundle_size ?? 1)} onChange={(e) => set("bundle_size", Number(e.target.value))} />
          </div>
          <div>
            <Label htmlFor="p-yen">Yen delivered</Label>
            <input id="p-yen" type="number" min={0} className="field tabular" value={String(f.yen_amount ?? 0)} onChange={(e) => set("yen_amount", Number(e.target.value))} />
          </div>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="p-desc" hint={`${String(f.description ?? "").length}/500`}>Description</Label>
          <textarea id="p-desc" rows={2} maxLength={500} className="field resize-y" value={String(f.description ?? "")} onChange={(e) => set("description", e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="p-gp" hint="optional">Gamepass link</Label>
          <input
            id="p-gp"
            type="url"
            className="field"
            value={String(f.gamepass_url ?? "")}
            onChange={(e) => set("gamepass_url", e.target.value)}
            placeholder="https://www.roblox.com/game-pass/…"
          />
          <p className="mt-1 text-[11.5px] text-silver-dim">Shown as a Gamepass button on this product. Leave empty if there isn&apos;t one.</p>
        </div>
        <div className="sm:col-span-2">
          <Label hint="optional">Image</Label>
          <ImageUpload kind="products" value={String(f.image_url ?? "")} onChange={(v) => set("image_url", v)} />
        </div>
        <div className="flex items-center justify-between gap-4 sm:col-span-2">
          <label className="flex items-center gap-2.5 text-[13px] text-silver">
            <input type="checkbox" className="accent-[#e5162b]" checked={!!f.featured} onChange={(e) => set("featured", e.target.checked)} />
            Feature on the homepage
          </label>
          <label className="flex items-center gap-2 text-[13px] text-silver">
            Sort order
            <input type="number" className="field tabular !w-20 !py-1.5" value={String(f.sort_order ?? 0)} onChange={(e) => set("sort_order", Number(e.target.value))} />
          </label>
        </div>
        {p && p.price !== price && (
          <div className="sm:col-span-2">
            <Badge tone="amber">
              Price change: {fmt(p.price)} → {fmt(price)} R$ — this is recorded in the activity log
            </Badge>
          </div>
        )}
      </form>
    </Dialog>
  );
}

function CategoryDialog({ category, onClose }: { category: Category | "new" | null; onClose: () => void }) {
  const c = category && category !== "new" ? category : null;
  const [f, setF] = useState<CategoryInput>({ name: "", slug: "" });
  const [slugTouched, setSlugTouched] = useState(false);
  const { run, pending } = useAction();
  useEffect(() => {
    if (!category) return;
    setF(c ? { name: c.name, slug: c.slug, description: c.description, sort_order: c.sort_order } : { name: "", slug: "", description: "", sort_order: 10 });
    setSlugTouched(!!c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);
  const slugify = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  return (
    <Dialog
      open={!!category}
      onClose={onClose}
      title={c ? `Edit ${c.name}` : "New category"}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="category-form" loading={pending}>
            Save category
          </Button>
        </>
      }
    >
      <form
        id="category-form"
        className="grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await run(() => saveCategory(c?.id ?? null, f));
          if (r.ok) onClose();
        }}
      >
        <div>
          <Label htmlFor="c-name">Name</Label>
          <input id="c-name" required className="field" value={String(f.name)} onChange={(e) => setF((x) => ({ ...x, name: e.target.value, slug: slugTouched ? x.slug : slugify(e.target.value) }))} />
        </div>
        <div>
          <Label htmlFor="c-slug" hint="used in links">Slug</Label>
          <input
            id="c-slug"
            required
            className="field font-mono text-[13px]"
            value={String(f.slug)}
            onChange={(e) => {
              setSlugTouched(true);
              setF((x) => ({ ...x, slug: e.target.value }));
            }}
          />
        </div>
        <div>
          <Label htmlFor="c-desc" hint="optional">Description</Label>
          <input id="c-desc" className="field" value={String(f.description ?? "")} onChange={(e) => setF((x) => ({ ...x, description: e.target.value }))} />
        </div>
        <div>
          <Label htmlFor="c-sort">Sort order</Label>
          <input id="c-sort" type="number" className="field tabular !w-28" value={String(f.sort_order ?? 0)} onChange={(e) => setF((x) => ({ ...x, sort_order: Number(e.target.value) }))} />
        </div>
      </form>
    </Dialog>
  );
}
