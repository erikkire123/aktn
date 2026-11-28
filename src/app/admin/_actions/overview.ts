"use server";
import { z } from "zod";
import { action } from "@/lib/action";
import { requireAction } from "@/lib/auth";
import { revenueSeries } from "@/lib/data/admin";

export async function getRevenueSeries(range: string) {
  return action<Awaited<ReturnType<typeof revenueSeries>>>(async () => {
    await requireAction("orders.view");
    const r = z.enum(["7d", "30d", "90d", "12m", "all"]).parse(range);
    return { ok: true, data: await revenueSeries(r) };
  });
}
