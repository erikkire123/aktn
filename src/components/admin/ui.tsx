import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";
import { Badge } from "../ui/primitives";

export function PageTitle({ title, sub, actions, back }: { title: string; sub?: ReactNode; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-7">
      {back && (
        <Link href={back.href} className="mb-3 inline-block text-[13px] text-silver-dim hover:text-paper">
          ‹ {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-[28px] font-semibold leading-tight">{title}</h1>
          {sub && <p className="mt-1 text-[14px] text-silver-dim">{sub}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Kpi({ label, value, hint, accent }: { label: string; value: ReactNode; hint?: ReactNode; accent?: boolean }) {
  return (
    <div className={cn("glass rounded-2xl p-4", accent && "border-crimson/25 bg-[linear-gradient(180deg,rgb(229_22_43/0.09),transparent)]")}>
      <p className="text-[12px] text-silver-dim">{label}</p>
      <p className="tabular display mt-2 text-[24px] font-semibold leading-none">{value}</p>
      {hint && <p className="mt-2 text-[11.5px] text-silver-dim">{hint}</p>}
    </div>
  );
}

export function Panel({ title, action, children, className, bodyClass }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cn("glass rounded-2xl", className)}>
      {(title || action) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.05] px-5 py-3.5">
          <h2 className="text-[14px] font-semibold">{title}</h2>
          {action}
        </header>
      )}
      <div className={cn("p-5", bodyClass)}>{children}</div>
    </section>
  );
}

const STATUS_TONE: Record<OrderStatus, "amber" | "green" | "muted" | "blue"> = { pending: "amber", completed: "green", cancelled: "muted", refunded: "blue" };
export const STATUS_LABEL: Record<OrderStatus, string> = { pending: "Pending", completed: "Completed", cancelled: "Cancelled", refunded: "Refunded" };

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;
}

export const PAYMENT_LABEL = { gamepass: "Gamepass", premium: "Premium", other: "Other" } as const;

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return <th className={cn("whitespace-nowrap px-4 py-2.5 text-left text-[12px] font-medium text-silver-dim", className)}>{children}</th>;
}
export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cn("px-4 py-3 align-middle", className)}>{children}</td>;
}
