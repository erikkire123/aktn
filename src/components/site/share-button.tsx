"use client";
import { Check, Link2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function ShareButton({ path, label = "Copy link" }: { path: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(`${window.location.origin}${path}`);
          setDone(true);
          toast.success("Profile link copied");
          setTimeout(() => setDone(false), 2000);
        } catch {
          toast.error("Couldn't copy the link");
        }
      }}
      className="glass inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium text-silver transition hover:bg-white/[0.08] hover:text-paper"
    >
      {done ? <Check className="size-3.5" /> : <Link2 className="size-3.5" />} {done ? "Copied" : label}
    </button>
  );
}
