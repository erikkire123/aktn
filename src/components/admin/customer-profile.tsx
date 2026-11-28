"use client";
import { Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteCustomer, updateCustomer } from "@/app/admin/_actions/customers";
import { cn } from "@/lib/format";
import type { CustomerStats } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { Button } from "../ui/button";
import { ConfirmDialog } from "../ui/dialog";
import { CustomerDialog } from "./customer-dialog";

export function CustomerActions({ customer, canManage, canDelete }: { customer: CustomerStats; canManage: boolean; canDelete: boolean }) {
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const { run, pending } = useAction();
  const router = useRouter();
  return (
    <>
      {canManage && (
        <>
          <Button variant="secondary" onClick={() => run(() => updateCustomer(customer.id, { hide_from_leaderboard: !customer.hide_from_leaderboard }))} disabled={pending}>
            {customer.hide_from_leaderboard ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
            {customer.hide_from_leaderboard ? "Show on leaderboard" : "Hide from leaderboard"}
          </Button>
          <Button variant="secondary" onClick={() => setEditing(true)}>
            <Pencil className="size-4" /> Edit
          </Button>
        </>
      )}
      {canDelete && (
        <Button variant="danger" onClick={() => setConfirm(true)} disabled={customer.completed_orders > 0} title={customer.completed_orders ? "Customers with orders can't be deleted" : undefined}>
          <Trash2 className="size-4" />
        </Button>
      )}
      <CustomerDialog open={editing} onClose={() => setEditing(false)} customer={customer} />
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title={`Delete ${customer.roblox_username}?`}
        body="Only customers without any orders can be deleted. This can't be undone."
        loading={pending}
        onConfirm={async () => {
          const r = await run(() => deleteCustomer(customer.id), { refresh: false });
          if (r.ok) router.push("/admin/customers");
          else setConfirm(false);
        }}
      />
    </>
  );
}

export function NotesEditor({ customer, canManage }: { customer: CustomerStats; canManage: boolean }) {
  const [notes, setNotes] = useState(customer.notes);
  const { run, pending } = useAction();
  const dirty = notes !== customer.notes;
  return (
    <div>
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        readOnly={!canManage}
        rows={5}
        className="field resize-y"
        placeholder={canManage ? "Private notes — payment preferences, trust level, ticket references…" : "No notes"}
        aria-label="Private notes"
      />
      {canManage && (
        <div className={cn("mt-2 flex justify-end transition-opacity", dirty ? "opacity-100" : "pointer-events-none opacity-0")}>
          <Button size="sm" loading={pending} onClick={() => run(() => updateCustomer(customer.id, { notes }))}>
            Save notes
          </Button>
        </div>
      )}
    </div>
  );
}
