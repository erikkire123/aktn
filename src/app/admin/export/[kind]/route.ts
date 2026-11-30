import { NextResponse, type NextRequest } from "next/server";
import { can, getSessionState } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { listInvites, listInviterStats, listRedemptions } from "@/lib/data/invites";
import { memberDirectory } from "@/lib/data/members";
import type { Permission } from "@/lib/permissions";
import { rankFor } from "@/lib/ranks";
import { createServiceClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const PERM: Record<string, Permission> = {
  orders: "orders.view",
  customers: "customers.view",
  invites: "invites.manage",
  inviters: "invites.manage",
  redemptions: "invites.manage",
  members: "invites.manage",
};

/** Spreadsheet export of any table — open in Excel / Google Sheets. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const perm = PERM[kind];
  if (!perm) return NextResponse.json({ error: "Unknown export" }, { status: 404 });
  const s = await getSessionState();
  if (s.status !== "ok" || !can(s.admin, perm)) return NextResponse.json({ error: "Not allowed" }, { status: 403 });

  const db = createServiceClient();
  let csv = "";
  if (kind === "orders") {
    const { data } = await db.from("orders").select("*, customer:customers(roblox_username, discord_username, discord_id), items:order_items(product_name, quantity, line_total)").order("order_number");
    csv = toCsv(
      (data ?? []).map((o) => ({
        order: o.order_number,
        date: o.transaction_at ?? "",
        status: o.status,
        customer: o.customer?.roblox_username ?? "",
        discord: o.customer?.discord_username ?? "",
        discord_id: o.customer?.discord_id ?? "",
        payment: o.payment_method,
        items: (o.items ?? []).map((i: { product_name: string; quantity: number }) => `${i.product_name} x${i.quantity}`).join("; "),
        subtotal_robux: o.subtotal,
        discount: o.discount_source === "none" ? "" : `${o.discount_percent}% (${o.discount_source})`,
        discount_robux: o.discount_amount,
        total_robux: o.total,
        yen: o.yen_total,
        notes: o.notes,
      })),
    );
  } else if (kind === "customers") {
    const { data } = await db.from("customer_stats").select("*").order("total_spent", { ascending: false });
    csv = toCsv(
      (data ?? []).map((c) => ({
        roblox_username: c.roblox_username,
        roblox_user_id: c.roblox_user_id ?? "",
        discord_username: c.discord_username ?? "",
        discord_id: c.discord_id ?? "",
        rank: rankFor(c.completed_orders, Number(c.total_spent)).name,
        completed_orders: c.completed_orders,
        total_spent_robux: c.total_spent,
        total_yen: c.total_yen,
        first_purchase: c.first_purchase_at ?? "",
        last_purchase: c.last_purchase_at ?? "",
        hidden: c.hide_from_leaderboard ? "yes" : "",
        notes: c.notes,
      })),
    );
  } else if (kind === "invites") {
    const rows = await listInvites();
    csv = toCsv(
      rows.map((i) => ({
        inviter: i.inviter_name,
        inviter_id: i.inviter_id,
        invited: i.invited_name,
        invited_id: i.invited_id,
        joined_at: i.joined_at ?? "",
        status: i.status,
        reward_yen: i.reward_yen,
        redeemed: i.redemption_id ? "yes" : "no",
        source: i.source,
        invite_code: i.invite_code ?? "",
        recorded_at: i.created_at,
        notes: i.notes,
      })),
    );
  } else if (kind === "inviters") {
    const rows = await listInviterStats();
    csv = toCsv(rows.map((r) => ({ inviter: r.inviter_name, inviter_id: r.inviter_id, valid: r.valid_invites, fake: r.fake_invites, left: r.left_invites, earned_yen: r.earned_yen, redeemed_yen: r.redeemed_yen, owed_yen: r.owed_yen, last_invite: r.last_invite_at ?? "" })));
  } else if (kind === "redemptions") {
    const rows = await listRedemptions();
    csv = toCsv(rows.map((r) => ({ date: r.created_at, inviter: r.inviter_name, inviter_id: r.inviter_id, invites: r.invites_count, yen: r.yen, by: r.created_by_name ?? "", notes: r.notes })));
  } else if (kind === "members") {
    const { rows } = await memberDirectory();
    csv = toCsv(
      rows.map((r) => ({
        name: r.name,
        username: r.username ?? "",
        discord_id: r.id,
        in_server: r.inServer ? "yes" : "no",
        joined_at: r.joinedAt ?? "",
        invited_by: r.invitedByName ?? "",
        invited_by_id: r.invitedById ?? "",
        valid_invites: r.invitesMade,
        owed_yen: r.owedYen,
        roblox: r.roblox ?? "",
        spent_robux: r.spent,
        orders: r.orders,
      })),
    );
  }

  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="aktn-${kind}-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
