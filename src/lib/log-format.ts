/** Human-friendly labels for activity log actions. */
const LABELS: Record<string, string> = {
  "order.created": "Order created",
  "order.updated": "Order edited",
  "order.completed": "Order completed",
  "order.pending": "Order set to pending",
  "order.cancelled": "Order cancelled",
  "order.refunded": "Order refunded",
  "order.deleted": "Order deleted",
  "customer.created": "Customer added",
  "customer.updated": "Customer edited",
  "customer.notes_updated": "Customer notes updated",
  "customer.hidden_from_leaderboard": "Hidden from leaderboard",
  "customer.shown_on_leaderboard": "Shown on leaderboard",
  "customer.deleted": "Customer deleted",
  "customer.rank_changed": "Customer rank changed",
  "product.created": "Product added",
  "product.updated": "Product edited",
  "product.price_changed": "Price changed",
  "product.stock_changed": "Stock changed",
  "product.deleted": "Product removed",
  "category.created": "Category created",
  "category.updated": "Category edited",
  "category.deleted": "Category deleted",
  "staff.created": "Team member added",
  "staff.updated": "Team member edited",
  "staff.deleted": "Team member removed",
  "testimonial.created": "Testimonial added",
  "testimonial.updated": "Testimonial edited",
  "testimonial.deleted": "Testimonial deleted",
  "admin.added": "Admin access granted",
  "admin.updated": "Admin edited",
  "admin.permissions_changed": "Permissions changed",
  "admin.suspended": "Admin suspended",
  "admin.reactivated": "Admin reactivated",
  "admin.removed": "Admin access removed",
  "admin.signed_in": "Signed in",
  "settings.customer_roles": "Profile roles changed",
  "settings.invite_reward": "Yen per invite changed",
  "invite.added": "Invite added",
  "invite.updated": "Invite edited",
  "invite.deleted": "Invite removed",
  "invite.imported": "Invites imported",
  "invite.redeemed": "Invites redeemed",
  "invite.redemption_undone": "Redemption undone",
};

export const actionLabel = (a: string) => LABELS[a] ?? a;

export function actionTone(a: string): "red" | "green" | "amber" | "blue" | "neutral" | "muted" {
  if (a.endsWith("deleted") || a.endsWith("removed") || a.endsWith("cancelled") || a.endsWith("suspended")) return "red";
  if (a.endsWith("completed") || a.endsWith("created") || a.endsWith("added") || a === "customer.rank_changed") return "green";
  if (a.includes("price") || a.includes("permissions") || a.endsWith("refunded")) return "amber";
  if (a === "admin.signed_in") return "muted";
  return "neutral";
}

export const ACTION_GROUPS = [
  { value: "order", label: "Orders" },
  { value: "customer", label: "Customers" },
  { value: "product", label: "Products" },
  { value: "category", label: "Categories" },
  { value: "staff", label: "Team" },
  { value: "testimonial", label: "Testimonials" },
  { value: "admin", label: "Admin access" },
  { value: "settings", label: "Settings" },
  { value: "invite", label: "Invites" },
];

export function formatValue(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (Array.isArray(v)) return v.join(", ") || "—";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}
