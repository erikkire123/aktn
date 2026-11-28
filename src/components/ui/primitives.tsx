import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/format";

export function Glass({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("glass rounded-2xl", className)} {...p} />;
}

export function Badge({ className, children, tone = "neutral" }: { className?: string; children: ReactNode; tone?: "neutral" | "red" | "green" | "amber" | "blue" | "muted" }) {
  const tones = {
    neutral: "text-silver border-white/10 bg-white/[0.04]",
    red: "text-red-200 border-red-400/25 bg-red-500/10",
    green: "text-emerald-200 border-emerald-400/20 bg-emerald-400/[0.08]",
    amber: "text-amber-200 border-amber-300/20 bg-amber-300/[0.07]",
    blue: "text-sky-200 border-sky-300/20 bg-sky-300/[0.07]",
    muted: "text-white/40 border-white/[0.06] bg-transparent",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4", tones[tone], className)}>
      {children}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} />;
}

export function EmptyState({ icon, title, body, action, className }: { icon?: ReactNode; title: string; body?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center", className)}>
      {icon && <div className="mb-3 text-white/30">{icon}</div>}
      <p className="text-sm font-medium text-paper">{title}</p>
      {body && <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-silver-dim">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SectionHeading({ title, sub, action, className }: { title: string; sub?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-7 flex flex-wrap items-end justify-between gap-4", className)}>
      <div>
        <h2 className="display text-[26px] font-semibold leading-tight text-paper sm:text-[32px]">{title}</h2>
        {sub && <p className="mt-1.5 max-w-xl text-[15px] leading-relaxed text-silver-dim">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Label({ children, htmlFor, hint }: { children: ReactNode; htmlFor?: string; hint?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline justify-between text-[13px] font-medium text-silver">
      <span>{children}</span>
      {hint && <span className="text-[11px] font-normal text-white/35">{hint}</span>}
    </label>
  );
}

export function Avatar({ src, name, size = 40, className }: { src?: string | null; name: string; size?: number; className?: string }) {
  const initials = name.normalize("NFKD").replace(/[^\p{L}\p{N} ]/gu, "").trim().slice(0, 2).toUpperCase() || "?";
  return (
    <span
      className={cn("relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-gradient-to-b from-oxblood-700 to-oxblood-900 font-semibold text-silver", className)}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-cover" loading="lazy" referrerPolicy="no-referrer" />
      ) : (
        initials
      )}
    </span>
  );
}

export function RobuxIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("inline-block", className)} aria-hidden fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinejoin="round">
      <path d="M12 2.8 20 7.4v9.2l-8 4.6-8-4.6V7.4z" />
      <rect x="9.3" y="9.3" width="5.4" height="5.4" rx="0.6" />
    </svg>
  );
}
