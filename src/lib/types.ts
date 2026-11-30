export type StockStatus = "in_stock" | "low_stock" | "out_of_stock" | "unavailable";
export type OrderStatus = "pending" | "completed" | "cancelled" | "refunded";
export type PaymentMethod = "gamepass" | "plus" | "other";
export type AdminRole = "owner" | "administrator" | "moderator";

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  sort_order: number;
}

export interface Product {
  id: string;
  category_id: string;
  group_name: string | null;
  name: string;
  description: string;
  price: number;
  bundle_size: number;
  yen_amount: number;
  image_url: string | null;
  gamepass_url: string | null;
  stock_status: StockStatus;
  featured: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface Customer {
  id: string;
  roblox_username: string;
  roblox_user_id: number | null;
  discord_username: string | null;
  discord_id: string | null;
  notes: string;
  hide_from_leaderboard: boolean;
  created_at: string;
  updated_at: string;
}

export interface CustomerStats extends Customer {
  completed_orders: number;
  total_spent: number;
  total_yen: number;
  first_purchase_at: string | null;
  last_purchase_at: string | null;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  category_name: string;
  unit_price: number;
  quantity: number;
  yen_amount: number;
  line_total: number;
}

export interface Order {
  id: string;
  order_number: number;
  customer_id: string;
  status: OrderStatus;
  payment_method: PaymentMethod;
  subtotal: number;
  discount_percent: number;
  discount_source: string;
  discount_amount: number;
  total: number;
  yen_total: number;
  notes: string;
  transaction_at: string | null; // null = date unknown
  completed_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface StaffMember {
  id: string;
  display_name: string;
  position: string;
  is_owner: boolean;
  discord_id: string | null;
  discord_username: string | null;
  avatar_url: string | null;
  description: string;
  sort_order: number;
  is_visible: boolean;
}

export interface Testimonial {
  id: string;
  author_name: string;
  customer_id: string | null;
  content: string;
  rating: number | null;
  is_published: boolean;
  created_at: string;
}

export interface AdminUser {
  discord_id: string;
  display_name: string;
  role: Exclude<AdminRole, "owner">;
  permissions: string[];
  is_active: boolean;
  added_by: string | null;
  created_at: string;
}

export interface ActivityLog {
  id: number;
  action: string;
  actor_discord_id: string | null;
  actor_name: string | null;
  entity_type: string | null;
  entity_id: string | null;
  entity_label: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  created_at: string;
}

export interface PublicStats {
  total_customers: number;
  completed_orders: number;
  total_yen: number;
}

export interface LeaderboardRow {
  rank_position: number;
  roblox_username: string;
  roblox_user_id: number | null;
  completed_orders: number;
  total_spent: number;
}

export type ActionResult<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string };

export type InviteStatus = "valid" | "fake" | "left";

export interface Invite {
  id: string;
  inviter_id: string;
  inviter_name: string;
  invited_id: string;
  invited_name: string;
  joined_at: string | null;
  status: InviteStatus;
  reward_yen: number;
  redemption_id: string | null;
  source: "manual" | "import" | "bot" | "discord";
  invite_code: string | null;
  notes: string;
  created_by: string | null;
  created_at: string;
}

export interface InviteRedemption {
  id: string;
  inviter_id: string;
  inviter_name: string;
  yen: number;
  invites_count: number;
  notes: string;
  created_by: string | null;
  created_by_name: string | null;
  created_at: string;
}

export interface InviterStats {
  inviter_id: string;
  inviter_name: string;
  valid_invites: number;
  fake_invites: number;
  left_invites: number;
  earned_yen: number;
  redeemed_yen: number;
  owed_yen: number;
  unredeemed_invites: number;
  last_invite_at: string | null;
}
