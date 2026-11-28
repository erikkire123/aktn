"use client";
import { Crown, KeyRound, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { removeAdmin, saveAdmin, type AdminInput } from "@/app/admin/_actions/access";
import { cn, date } from "@/lib/format";
import { ADMINISTRATOR_DEFAULT, MODERATOR_ALLOWED, MODERATOR_DEFAULT, PERMISSIONS, type Permission } from "@/lib/permissions";
import type { AdminUser } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { Button } from "../ui/button";
import { ConfirmDialog, Dialog } from "../ui/dialog";
import { Badge, EmptyState, Label } from "../ui/primitives";
import { Segmented } from "../ui/segmented";

export function AccessManager({ admins, owners }: { admins: AdminUser[]; owners: string[] }) {
  const [editing, setEditing] = useState<AdminUser | "new" | null>(null);
  const [del, setDel] = useState<AdminUser | null>(null);
  const { run, pending } = useAction();

  return (
    <>
      <section className="glass mb-4 rounded-2xl p-5">
        <h2 className="flex items-center gap-2 text-[14px] font-semibold">
          <Crown className="size-4 text-crimson" /> Owners
        </h2>
        <p className="mt-1 text-[12.5px] text-silver-dim">Owners have full access and are set in the OWNER_DISCORD_IDS environment variable, so nobody can remove or demote them from the dashboard.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {owners.map((o) => (
            <span key={o} className="rounded-full border border-crimson/25 bg-crimson/[0.07] px-3 py-1 font-mono text-[12px] text-red-100">
              {o}
            </span>
          ))}
        </div>
      </section>

      <div className="mb-4 flex justify-between">
        <h2 className="text-[15px] font-semibold">Administrators & moderators</h2>
        <Button size="sm" onClick={() => setEditing("new")}>
          <Plus className="size-4" /> Grant access
        </Button>
      </div>
      {admins.length === 0 ? (
        <EmptyState icon={<KeyRound className="size-6" />} title="Only owners can sign in" body="Grant a staff member access with their Discord ID. They sign in with Discord — no passwords." />
      ) : (
        <ul className="glass divide-y divide-white/[0.05] rounded-2xl">
          {admins.map((a) => (
            <li key={a.discord_id} className={cn("flex flex-wrap items-center gap-4 px-5 py-3.5", !a.is_active && "opacity-55")}>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-medium">
                  {a.display_name}
                  <Badge tone={a.role === "administrator" ? "blue" : "neutral"}>{a.role === "administrator" ? "Administrator" : "Moderator"}</Badge>
                  {!a.is_active && <Badge tone="red">Suspended</Badge>}
                </p>
                <p className="text-[12px] text-silver-dim">
                  <span className="font-mono">{a.discord_id}</span> · {a.permissions.length} permission{a.permissions.length === 1 ? "" : "s"} · added {date(a.created_at)}
                </p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setEditing(a)} aria-label={`Edit ${a.display_name}`}>
                <Pencil className="size-3.5" />
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setDel(a)} aria-label={`Remove ${a.display_name}`}>
                <Trash2 className="size-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <AdminDialog admin={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        loading={pending}
        title={`Remove ${del?.display_name}'s access?`}
        body="They're signed out of the dashboard on their next request. Their past actions stay in the activity log."
        confirmLabel="Remove access"
        onConfirm={async () => {
          if (!del) return;
          const r = await run(() => removeAdmin(del.discord_id));
          if (r.ok) setDel(null);
        }}
      />
    </>
  );
}

function AdminDialog({ admin, onClose }: { admin: AdminUser | "new" | null; onClose: () => void }) {
  const a = admin && admin !== "new" ? admin : null;
  const [f, setF] = useState<AdminInput>({ discord_id: "", display_name: "", role: "moderator", permissions: [...MODERATOR_DEFAULT], is_active: true });
  const { run, pending } = useAction();
  useEffect(() => {
    if (!admin) return;
    setF(a ? { discord_id: a.discord_id, display_name: a.display_name, role: a.role, permissions: a.permissions, is_active: a.is_active } : { discord_id: "", display_name: "", role: "moderator", permissions: [...MODERATOR_DEFAULT], is_active: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [admin]);

  const allowed = (Object.keys(PERMISSIONS) as Permission[]).filter((p) => f.role === "administrator" || MODERATOR_ALLOWED.includes(p));
  const toggle = (p: string) => setF((x) => ({ ...x, permissions: x.permissions.includes(p) ? x.permissions.filter((y) => y !== p) : [...x.permissions, p] }));

  return (
    <Dialog
      open={!!admin}
      onClose={onClose}
      size="lg"
      title={a ? `Edit ${a.display_name}` : "Grant dashboard access"}
      description="Access is tied to a Discord account. Only owners can change this."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="admin-form" loading={pending}>
            {a ? "Save access" : "Grant access"}
          </Button>
        </>
      }
    >
      <form
        id="admin-form"
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await run(() => saveAdmin(!a, f));
          if (r.ok) onClose();
        }}
      >
        <div>
          <Label htmlFor="a-name">Name</Label>
          <input id="a-name" required className="field" value={f.display_name} onChange={(e) => setF((x) => ({ ...x, display_name: e.target.value }))} />
        </div>
        <div>
          <Label htmlFor="a-id">Discord ID</Label>
          <input id="a-id" required readOnly={!!a} inputMode="numeric" className="field tabular read-only:opacity-60" value={f.discord_id} onChange={(e) => setF((x) => ({ ...x, discord_id: e.target.value.replace(/\D/g, "") }))} />
        </div>
        <div className="sm:col-span-2">
          <Label>Role</Label>
          <Segmented
            value={f.role}
            onChange={(role) => setF((x) => ({ ...x, role, permissions: role === "administrator" ? [...ADMINISTRATOR_DEFAULT] : [...MODERATOR_DEFAULT] }))}
            options={[
              { value: "moderator", label: "Moderator" },
              { value: "administrator", label: "Administrator" },
            ]}
          />
          <p className="mt-1.5 text-[12px] text-silver-dim">
            {f.role === "moderator" ? "Moderators are limited to orders and customers, and can never delete." : "Administrators can be given any permission except managing staff access."}
          </p>
        </div>
        <fieldset className="sm:col-span-2">
          <legend className="mb-2 text-[13px] font-medium text-silver">Permissions</legend>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {allowed.map((p) => (
              <label key={p} className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-white/[0.06] px-3 py-2 text-[13px] hover:border-white/12">
                <input type="checkbox" className="mt-0.5 accent-[#e5162b]" checked={f.permissions.includes(p)} onChange={() => toggle(p)} />
                <span>
                  <span className="block text-paper">{PERMISSIONS[p as keyof typeof PERMISSIONS]}</span>
                  <span className="font-mono text-[11px] text-silver-dim">{p}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {a && (
          <label className="flex items-center gap-2 text-[13px] text-silver sm:col-span-2">
            <input type="checkbox" className="accent-[#e5162b]" checked={!f.is_active} onChange={(e) => setF((x) => ({ ...x, is_active: !e.target.checked }))} />
            Suspend (keeps the record, blocks sign-in)
          </label>
        )}
      </form>
    </Dialog>
  );
}
