"use client";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { createCustomer, lookupRobloxId, updateCustomer, type CustomerInput } from "@/app/admin/_actions/customers";
import { useAction } from "@/lib/use-action";
import type { Customer } from "@/lib/types";
import { Button } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { Label } from "../ui/primitives";

const blank: CustomerInput = { roblox_username: "", roblox_user_id: "", discord_username: "", discord_id: "", notes: "", hide_from_leaderboard: false };

export function CustomerDialog({
  open,
  onClose,
  customer,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  customer?: Customer | null;
  onSaved?: (c: { id: string; roblox_username: string }) => void;
}) {
  const [form, setForm] = useState<CustomerInput>(blank);
  const { run, pending } = useAction();
  const [looking, setLooking] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      customer
        ? {
            roblox_username: customer.roblox_username,
            roblox_user_id: customer.roblox_user_id ? String(customer.roblox_user_id) : "",
            discord_username: customer.discord_username ?? "",
            discord_id: customer.discord_id ?? "",
            notes: customer.notes,
            hide_from_leaderboard: customer.hide_from_leaderboard,
          }
        : blank,
    );
  }, [open, customer]);

  const set = <K extends keyof CustomerInput>(k: K, v: CustomerInput[K]) => setForm((f) => ({ ...f, [k]: v }));

  const lookup = async () => {
    if (!form.roblox_username) return;
    setLooking(true);
    const r = await lookupRobloxId(String(form.roblox_username));
    setLooking(false);
    if (r.ok && r.data) {
      setForm((f) => ({ ...f, roblox_user_id: String(r.data!.id), roblox_username: r.data!.name }));
      toast.success(`Found ${r.data.name}`, { description: `User ID ${r.data.id}` });
    } else if (!r.ok) toast.error(r.error);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (customer) {
      const r = await run(() => updateCustomer(customer.id, form));
      if (r.ok) onClose();
    } else {
      const r = await run(() => createCustomer(form));
      if (r.ok && r.data) {
        onSaved?.(r.data);
        onClose();
      }
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={customer ? "Edit customer" : "Add customer"}
      description="Customer profiles are private to staff. Only the Roblox username is shown on the public leaderboard."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="customer-form" loading={pending}>
            {customer ? "Save customer" : "Add customer"}
          </Button>
        </>
      }
    >
      <form id="customer-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="c-user">Roblox username</Label>
          <div className="flex gap-2">
            <input id="c-user" required className="field" value={String(form.roblox_username)} onChange={(e) => set("roblox_username", e.target.value)} placeholder="e.g. Builderman" autoComplete="off" />
            <Button type="button" variant="secondary" onClick={lookup} loading={looking} title="Look up user ID on Roblox">
              {!looking && <Search className="size-4" />} Look up
            </Button>
          </div>
        </div>
        <div>
          <Label htmlFor="c-rid" hint="optional">Roblox user ID</Label>
          <input id="c-rid" inputMode="numeric" className="field tabular" value={String(form.roblox_user_id ?? "")} onChange={(e) => set("roblox_user_id", e.target.value.replace(/\D/g, ""))} />
        </div>
        <div>
          <Label htmlFor="c-du" hint="optional">Discord username</Label>
          <input id="c-du" className="field" value={String(form.discord_username ?? "")} onChange={(e) => set("discord_username", e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="c-did" hint="optional">Discord user ID</Label>
          <input id="c-did" inputMode="numeric" className="field tabular" value={String(form.discord_id ?? "")} onChange={(e) => set("discord_id", e.target.value.replace(/\D/g, ""))} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="c-notes" hint="staff only">Notes</Label>
          <textarea id="c-notes" rows={3} className="field resize-y" value={String(form.notes ?? "")} onChange={(e) => set("notes", e.target.value)} />
        </div>
        <label className="flex items-center gap-2.5 text-[13px] text-silver sm:col-span-2">
          <input type="checkbox" className="accent-[#e5162b]" checked={!!form.hide_from_leaderboard} onChange={(e) => set("hide_from_leaderboard", e.target.checked)} />
          Hide from the public leaderboard
        </label>
      </form>
    </Dialog>
  );
}
