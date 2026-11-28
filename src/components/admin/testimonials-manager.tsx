"use client";
import { Eye, EyeOff, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { deleteTestimonial, saveTestimonial, type TestimonialInput } from "@/app/admin/_actions/team";
import { date } from "@/lib/format";
import type { Testimonial } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { Button } from "../ui/button";
import { ConfirmDialog, Dialog } from "../ui/dialog";
import { Badge, EmptyState, Label } from "../ui/primitives";

export function TestimonialsManager({ items, customers }: { items: Testimonial[]; customers: { id: string; roblox_username: string }[] }) {
  const [editing, setEditing] = useState<Testimonial | "new" | null>(null);
  const [del, setDel] = useState<Testimonial | null>(null);
  const { run, pending } = useAction();
  const toInput = (t: Testimonial): TestimonialInput => ({ author_name: t.author_name, customer_id: t.customer_id ?? "", content: t.content, rating: t.rating ?? "", is_published: t.is_published });

  return (
    <>
      <Button className="mb-5" onClick={() => setEditing("new")}>
        <Plus className="size-4" /> Add testimonial
      </Button>
      {items.length === 0 ? (
        <EmptyState title="No testimonials yet" body="Copy real feedback from your Discord vouches channel. Only published ones show on the site." />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {items.map((t) => (
            <li key={t.id} className="glass flex flex-col rounded-2xl p-5">
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-2 text-[13px] font-medium">
                  {t.author_name}
                  {t.rating && (
                    <span className="flex items-center gap-0.5 text-[12px] text-silver-dim">
                      <Star className="size-3 fill-crimson text-crimson" /> {t.rating}
                    </span>
                  )}
                </span>
                <Badge tone={t.is_published ? "green" : "muted"}>{t.is_published ? "Published" : "Draft"}</Badge>
              </div>
              <p className="flex-1 text-[13.5px] leading-relaxed text-silver">“{t.content}”</p>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-[11.5px] text-silver-dim">{date(t.created_at)}</span>
                <div className="flex">
                  <Button size="sm" variant="ghost" onClick={() => run(() => saveTestimonial(t.id, { ...toInput(t), is_published: !t.is_published }))} disabled={pending}>
                    {t.is_published ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                    {t.is_published ? "Unpublish" : "Publish"}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(t)} aria-label="Edit">
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setDel(t)} aria-label="Delete">
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <TestimonialDialog item={editing} customers={customers} onClose={() => setEditing(null)} toInput={toInput} />
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        loading={pending}
        title="Delete testimonial?"
        body={`${del?.author_name}'s testimonial will be removed from the site.`}
        onConfirm={async () => {
          if (!del) return;
          const r = await run(() => deleteTestimonial(del.id));
          if (r.ok) setDel(null);
        }}
      />
    </>
  );
}

function TestimonialDialog({
  item,
  customers,
  onClose,
  toInput,
}: {
  item: Testimonial | "new" | null;
  customers: { id: string; roblox_username: string }[];
  onClose: () => void;
  toInput: (t: Testimonial) => TestimonialInput;
}) {
  const t = item && item !== "new" ? item : null;
  const [f, setF] = useState<TestimonialInput>({ author_name: "", content: "" });
  const { run, pending } = useAction();
  useEffect(() => {
    if (item) setF(t ? toInput(t) : { author_name: "", customer_id: "", content: "", rating: "", is_published: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item]);
  const set = <K extends keyof TestimonialInput>(k: K, v: TestimonialInput[K]) => setF((x) => ({ ...x, [k]: v }));
  return (
    <Dialog
      open={!!item}
      onClose={onClose}
      title={t ? "Edit testimonial" : "Add testimonial"}
      description="Only publish feedback a real customer actually gave."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="t-form" loading={pending}>
            Save
          </Button>
        </>
      }
    >
      <form
        id="t-form"
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await run(() => saveTestimonial(t?.id ?? null, f));
          if (r.ok) onClose();
        }}
      >
        <div>
          <Label htmlFor="t-author">Shown as</Label>
          <input id="t-author" required className="field" value={String(f.author_name)} onChange={(e) => set("author_name", e.target.value)} />
        </div>
        <div>
          <Label htmlFor="t-cust" hint="optional">Linked customer</Label>
          <select
            id="t-cust"
            className="field"
            value={String(f.customer_id ?? "")}
            onChange={(e) => {
              const c = customers.find((x) => x.id === e.target.value);
              setF((x) => ({ ...x, customer_id: e.target.value, author_name: x.author_name || c?.roblox_username || "" }));
            }}
          >
            <option value="">None</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.roblox_username}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="t-content" hint={`${String(f.content).length}/400`}>Testimonial</Label>
          <textarea id="t-content" required rows={4} maxLength={400} className="field resize-y" value={String(f.content)} onChange={(e) => set("content", e.target.value)} />
        </div>
        <div>
          <Label htmlFor="t-rating" hint="optional">Rating</Label>
          <select id="t-rating" className="field" value={String(f.rating ?? "")} onChange={(e) => set("rating", e.target.value === "" ? "" : Number(e.target.value))}>
            <option value="">No rating</option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} / 5
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-end gap-2 pb-2.5 text-[13px] text-silver">
          <input type="checkbox" className="accent-[#e5162b]" checked={!!f.is_published} onChange={(e) => set("is_published", e.target.checked)} />
          Published
        </label>
      </form>
    </Dialog>
  );
}
