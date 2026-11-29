"use client";
import { Crown, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { deleteStaff, saveStaff, type StaffInput } from "@/app/admin/_actions/team";
import type { StaffMember } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { Button } from "../ui/button";
import { ConfirmDialog, Dialog } from "../ui/dialog";
import { Avatar, Badge, EmptyState, Label } from "../ui/primitives";
import { ImageUpload } from "./image-upload";

export function TeamManager({
  staff,
  discordEnabled,
  profiles,
}: {
  staff: StaffMember[];
  discordEnabled: boolean;
  profiles: Record<string, { avatar: string | null; username: string } | null>;
}) {
  const [editing, setEditing] = useState<StaffMember | "new" | null>(null);
  const [del, setDel] = useState<StaffMember | null>(null);
  const { run, pending } = useAction();
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Button onClick={() => setEditing("new")}>
          <Plus className="size-4" /> Add team member
        </Button>
        <p className={discordEnabled ? "text-[12px] text-emerald-200/80" : "max-w-md text-[12px] text-amber-200/80"}>
          {discordEnabled
            ? "Discord connected — avatars and @usernames load from each member's Discord ID. An uploaded avatar overrides it."
            : "Discord isn't connected, so initials are shown. Add DISCORD_BOT_TOKEN in your hosting environment to load real Discord avatars (see README)."}
        </p>
      </div>
      {staff.length === 0 ? (
        <EmptyState title="No team members" body="Add the people who handle tickets." />
      ) : (
        <ul className="glass divide-y divide-white/[0.05] rounded-2xl">
          {staff.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-4 px-5 py-3.5">
              <Avatar src={s.avatar_url ?? profiles[s.id]?.avatar ?? null} name={s.display_name} size={40} className={s.is_owner ? "ring-1 ring-crimson/60" : ""} />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-medium">
                  {s.display_name}
                  {s.is_owner && (
                    <Badge tone="red">
                      <Crown className="size-3" /> Owner
                    </Badge>
                  )}
                  {!s.is_visible && (
                    <Badge tone="muted">
                      <EyeOff className="size-3" /> Hidden
                    </Badge>
                  )}
                </p>
                <p className="text-[12px] text-silver-dim">
                  {s.position}
                  {profiles[s.id] && <span className="ml-2 text-silver">@{profiles[s.id]!.username}</span>}
                  {s.discord_id && <span className="ml-2 font-mono">{s.discord_id}</span>}
                  {s.discord_id && discordEnabled && !profiles[s.id] && <span className="ml-2 text-amber-200/80">· Discord user not found</span>}
                </p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setEditing(s)} aria-label={`Edit ${s.display_name}`}>
                <Pencil className="size-3.5" />
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setDel(s)} aria-label={`Remove ${s.display_name}`}>
                <Trash2 className="size-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <StaffDialog member={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        loading={pending}
        title={`Remove ${del?.display_name}?`}
        body="They'll disappear from the public team page. This doesn't change dashboard access — manage that under Staff access."
        confirmLabel="Remove"
        onConfirm={async () => {
          if (!del) return;
          const r = await run(() => deleteStaff(del.id));
          if (r.ok) setDel(null);
        }}
      />
    </>
  );
}

function StaffDialog({ member, onClose }: { member: StaffMember | "new" | null; onClose: () => void }) {
  const m = member && member !== "new" ? member : null;
  const [f, setF] = useState<StaffInput>({ display_name: "", position: "Staff" });
  const { run, pending } = useAction();
  useEffect(() => {
    if (!member) return;
    setF(
      m
        ? { display_name: m.display_name, position: m.position, is_owner: m.is_owner, discord_id: m.discord_id ?? "", discord_username: m.discord_username ?? "", avatar_url: m.avatar_url ?? "", description: m.description, sort_order: m.sort_order, is_visible: m.is_visible }
        : { display_name: "", position: "Staff", is_owner: false, discord_id: "", discord_username: "", avatar_url: "", description: "", sort_order: 10, is_visible: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [member]);
  const set = <K extends keyof StaffInput>(k: K, v: StaffInput[K]) => setF((x) => ({ ...x, [k]: v }));

  return (
    <Dialog
      open={!!member}
      onClose={onClose}
      title={m ? `Edit ${m.display_name}` : "Add team member"}
      description="This is the public team page only. Dashboard access is managed separately."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="staff-form" loading={pending}>
            Save
          </Button>
        </>
      }
    >
      <form
        id="staff-form"
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await run(() => saveStaff(m?.id ?? null, f));
          if (r.ok) onClose();
        }}
      >
        <div>
          <Label htmlFor="s-name">Display name</Label>
          <input id="s-name" required className="field" value={String(f.display_name)} onChange={(e) => set("display_name", e.target.value)} />
        </div>
        <div>
          <Label htmlFor="s-pos">Position</Label>
          <input id="s-pos" required className="field" value={String(f.position)} onChange={(e) => set("position", e.target.value)} placeholder="Staff, Moderator, Middleman…" />
        </div>
        <div>
          <Label htmlFor="s-did">Discord ID</Label>
          <input id="s-did" inputMode="numeric" className="field tabular" value={String(f.discord_id ?? "")} onChange={(e) => set("discord_id", e.target.value.replace(/\D/g, ""))} />
        </div>
        <div>
          <Label htmlFor="s-du" hint="optional">Discord username</Label>
          <input id="s-du" className="field" value={String(f.discord_username ?? "")} onChange={(e) => set("discord_username", e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="s-desc" hint={`${String(f.description ?? "").length}/280`}>Short description</Label>
          <textarea id="s-desc" rows={2} maxLength={280} className="field resize-y" value={String(f.description ?? "")} onChange={(e) => set("description", e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <Label hint="overrides Discord avatar">Avatar</Label>
          <ImageUpload kind="staff" value={String(f.avatar_url ?? "")} onChange={(v) => set("avatar_url", v)} />
        </div>
        <div className="flex flex-wrap items-center gap-5 sm:col-span-2">
          <label className="flex items-center gap-2 text-[13px] text-silver">
            <input type="checkbox" className="accent-[#e5162b]" checked={!!f.is_owner} onChange={(e) => set("is_owner", e.target.checked)} />
            Show as owner
          </label>
          <label className="flex items-center gap-2 text-[13px] text-silver">
            <input type="checkbox" className="accent-[#e5162b]" checked={!!f.is_visible} onChange={(e) => set("is_visible", e.target.checked)} />
            Visible on site
          </label>
          <label className="ml-auto flex items-center gap-2 text-[13px] text-silver">
            Order
            <input type="number" className="field tabular !w-20 !py-1.5" value={String(f.sort_order ?? 0)} onChange={(e) => set("sort_order", Number(e.target.value))} />
          </label>
        </div>
      </form>
    </Dialog>
  );
}
