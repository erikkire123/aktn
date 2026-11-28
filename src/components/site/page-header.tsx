import type { ReactNode } from "react";

export function PageHeader({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-10 pt-6">
      <h1 className="display text-silver-gradient text-[40px] font-semibold leading-[1.05] sm:text-[56px]">{title}</h1>
      {sub && <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-silver">{sub}</p>}
      {children}
    </div>
  );
}

export function Notice({ children, tone = "red" }: { children: ReactNode; tone?: "red" | "neutral" }) {
  return (
    <div className={tone === "red" ? "rounded-2xl border border-crimson/25 bg-crimson/[0.07] px-5 py-4 text-[14px] leading-relaxed text-red-100" : "glass rounded-2xl px-5 py-4 text-[14px] leading-relaxed text-silver"}>
      {children}
    </div>
  );
}
