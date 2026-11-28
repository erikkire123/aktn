"use client";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import type { ActionResult } from "./types";

/** Runs a server action, shows a toast, refreshes server data on success. */
export function useAction() {
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const run = useCallback(
    async <T,>(fn: () => Promise<ActionResult<T>>, opts: { success?: string; refresh?: boolean } = {}) => {
      setPending(true);
      try {
        const r = await fn();
        if (r.ok) {
          const msg = opts.success ?? r.message;
          if (msg) toast.success(msg);
          if (opts.refresh !== false) router.refresh();
        } else toast.error(r.error);
        return r;
      } catch {
        toast.error("Network error — check your connection and try again.");
        return { ok: false, error: "network" } as ActionResult<T>;
      } finally {
        setPending(false);
      }
    },
    [router],
  );
  return { run, pending };
}
