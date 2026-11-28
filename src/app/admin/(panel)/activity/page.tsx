import { Lock, Search } from "lucide-react";
import Link from "next/link";
import { ActivityList } from "@/components/admin/activity-list";
import { PageTitle, Panel } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { requirePage } from "@/lib/auth";
import { listLogs, logActors } from "@/lib/data/admin";
import { ACTION_GROUPS } from "@/lib/log-format";

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ q?: string; entity?: string; actor?: string; page?: string }> }) {
  await requirePage("logs.view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const [{ rows, total, size }, actors] = await Promise.all([listLogs({ q: sp.q, entity: sp.entity, actor: sp.actor, page }), logActors()]);
  const pages = Math.max(1, Math.ceil(total / size));
  const link = (p: number) => {
    const u = new URLSearchParams();
    if (sp.q) u.set("q", sp.q);
    if (sp.entity) u.set("entity", sp.entity);
    if (sp.actor) u.set("actor", sp.actor);
    if (p > 1) u.set("page", String(p));
    return `/admin/activity${u.size ? `?${u}` : ""}`;
  };

  return (
    <>
      <PageTitle
        title="Activity log"
        sub={
          <span className="inline-flex items-center gap-1.5">
            <Lock className="size-3.5" /> Append-only — entries can&apos;t be edited or deleted by anyone, including the owner.
          </span>
        }
      />
      <form className="mb-4 flex flex-col gap-2 md:flex-row" action="/admin/activity">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/30" />
          <input name="q" defaultValue={sp.q} placeholder="Search action, customer, order, product, admin…" className="field pl-9" />
        </div>
        <select name="entity" defaultValue={sp.entity ?? "all"} className="field md:!w-44" aria-label="Type">
          <option value="all">All types</option>
          {ACTION_GROUPS.map((g) => (
            <option key={g.value} value={g.value}>
              {g.label}
            </option>
          ))}
        </select>
        <select name="actor" defaultValue={sp.actor ?? ""} className="field md:!w-44" aria-label="Administrator">
          <option value="">Any admin</option>
          {actors.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        <button className={buttonClass("secondary")}>Filter</button>
      </form>
      <Panel bodyClass="!py-1">
        <ActivityList rows={rows} />
      </Panel>
      <div className="mt-4 flex items-center justify-between text-[13px] text-silver-dim">
        <span>
          {total.toLocaleString("en-US")} entr{total === 1 ? "y" : "ies"} · page {page} of {pages}
        </span>
        <div className="flex gap-2">
          {page > 1 && (
            <Link href={link(page - 1)} className={buttonClass("secondary", "sm")}>
              Newer
            </Link>
          )}
          {page < pages && (
            <Link href={link(page + 1)} className={buttonClass("secondary", "sm")}>
              Older
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
