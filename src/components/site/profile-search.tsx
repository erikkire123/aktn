"use client";
import { ArrowRight, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/format";

/** Jump to anyone's profile by Discord or Roblox username. */
export function ProfileSearch({ className, size = "lg" }: { className?: string; size?: "md" | "lg" }) {
  const [q, setQ] = useState("");
  const router = useRouter();
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const h = q.trim().replace(/^@/, "");
    if (h.length >= 2) router.push(`/u/${encodeURIComponent(h)}`);
  };
  return (
    <form onSubmit={go} className={cn("relative", className)} role="search">
      <Search className={cn("pointer-events-none absolute top-1/2 -translate-y-1/2 text-white/35", size === "lg" ? "left-5 size-5" : "left-4 size-4")} />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Discord or Roblox username"
        aria-label="Find a profile"
        autoComplete="off"
        spellCheck={false}
        className={cn(
          "w-full rounded-full border border-white/10 bg-white/[0.04] text-paper outline-none transition placeholder:text-white/35 focus:border-crimson/60 focus:bg-white/[0.06] focus:shadow-[0_0_0_4px_rgb(229_22_43/0.12)]",
          size === "lg" ? "h-14 pl-13 pr-14 text-[16px]" : "h-11 pl-11 pr-12 text-[14px]",
        )}
      />
      <button
        type="submit"
        disabled={q.trim().replace(/^@/, "").length < 2}
        aria-label="Open profile"
        className={cn(
          "absolute top-1/2 flex -translate-y-1/2 items-center justify-center rounded-full bg-crimson text-white transition hover:bg-crimson-bright disabled:bg-white/10 disabled:text-white/30",
          size === "lg" ? "right-2 size-10" : "right-1.5 size-8",
        )}
      >
        <ArrowRight className="size-4" />
      </button>
    </form>
  );
}
