-- =====================================================================
-- AKTN STORE — database schema
-- Run in the Supabase SQL editor (or `supabase db push`).
--
-- Security model
--   * The public website reads ONLY: categories, products, visible staff,
--     published testimonials, and two aggregate functions (public_stats,
--     public_leaderboard). Customer records, orders, admin users and logs are
--     never readable with the anon key.
--   * All admin writes happen in Next.js server actions using the service
--     role key, after the server has verified the Discord user against the
--     allowlist + permissions.
--   * activity_logs is append-only: UPDATE / DELETE / TRUNCATE are rejected by
--     triggers, which apply even to the service role.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------
do $$ begin
  create type stock_status as enum ('in_stock', 'low_stock', 'out_of_stock', 'unavailable');
exception when duplicate_object then null; end $$;

do $$ begin
  create type order_status as enum ('pending', 'completed', 'cancelled', 'refunded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_method as enum ('gamepass', 'premium', 'other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type admin_role as enum ('administrator', 'moderator');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------
create table if not exists categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name        text not null check (char_length(name) between 1 and 60),
  description text not null default '' check (char_length(description) <= 300),
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create or replace trigger categories_updated_at before update on categories
  for each row execute function set_updated_at();

create table if not exists products (
  id           uuid primary key default gen_random_uuid(),
  category_id  uuid not null references categories(id) on delete restrict,
  -- Products that share a group_name inside a category are shown as ONE card
  -- with a tier selector (e.g. "Release Crate" x1 / x10 / x100 / x1000).
  group_name   text check (group_name is null or char_length(group_name) between 1 and 60),
  name         text not null check (char_length(name) between 1 and 80),
  description  text not null default '' check (char_length(description) <= 500),
  price        integer not null check (price >= 0 and price <= 10000000),   -- Robux, gamepass price (incl. 30% surcharge)
  bundle_size  integer not null default 1 check (bundle_size between 1 and 1000000), -- units delivered per purchase
  yen_amount   bigint  not null default 0 check (yen_amount >= 0),           -- Yen delivered per purchase
  image_url    text check (image_url is null or image_url ~ '^https?://'),
  stock_status stock_status not null default 'in_stock',
  featured     boolean not null default false,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists products_category_idx on products(category_id, sort_order);
create or replace trigger products_updated_at before update on products
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------
-- Customers (managed by admins only — no public accounts)
-- ---------------------------------------------------------------------
create table if not exists customers (
  id                    uuid primary key default gen_random_uuid(),
  roblox_username       text not null check (roblox_username ~ '^[A-Za-z0-9_]{3,20}$'),
  roblox_user_id        bigint check (roblox_user_id is null or roblox_user_id > 0),
  discord_username      text check (discord_username is null or char_length(discord_username) between 2 and 40),
  discord_id            text check (discord_id is null or discord_id ~ '^[0-9]{15,21}$'),
  notes                 text not null default '' check (char_length(notes) <= 4000),
  hide_from_leaderboard boolean not null default false,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create unique index if not exists customers_roblox_username_key on customers (lower(roblox_username));
create unique index if not exists customers_roblox_user_id_key on customers (roblox_user_id) where roblox_user_id is not null;
create unique index if not exists customers_discord_id_key on customers (discord_id) where discord_id is not null;
create or replace trigger customers_updated_at before update on customers
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------
create table if not exists orders (
  id               uuid primary key default gen_random_uuid(),
  order_number     bigint generated always as identity (start with 1001) unique,
  customer_id      uuid not null references customers(id) on delete restrict,
  status           order_status not null default 'pending',
  payment_method   payment_method not null default 'gamepass',
  subtotal         integer not null check (subtotal >= 0),
  discount_percent numeric(5,2) not null default 0 check (discount_percent between 0 and 100),
  discount_source  text not null default 'none' check (char_length(discount_source) <= 60),
  discount_amount  integer not null default 0 check (discount_amount >= 0),
  total            integer not null check (total >= 0),          -- final amount paid (Robux)
  yen_total        bigint  not null default 0 check (yen_total >= 0),
  notes            text not null default '' check (char_length(notes) <= 4000),
  transaction_at   timestamptz not null default now(),
  completed_at     timestamptz,
  created_by       text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint orders_total_consistent check (total = subtotal - discount_amount)
);
create index if not exists orders_customer_idx on orders(customer_id, status);
create index if not exists orders_status_time_idx on orders(status, transaction_at desc);
create or replace trigger orders_updated_at before update on orders
  for each row execute function set_updated_at();

create table if not exists order_items (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references orders(id) on delete cascade,
  product_id    uuid references products(id) on delete set null,
  -- snapshots so history survives product edits / deletion
  product_name  text not null,
  category_name text not null default '',
  unit_price    integer not null check (unit_price >= 0),
  quantity      integer not null check (quantity between 1 and 100000),
  yen_amount    bigint  not null default 0 check (yen_amount >= 0),   -- per unit
  line_total    integer not null check (line_total >= 0),
  constraint order_items_line_consistent check (line_total = unit_price * quantity)
);
create index if not exists order_items_order_idx on order_items(order_id);
create index if not exists order_items_product_idx on order_items(product_id);

-- Stamp completed_at automatically.
create or replace function orders_stamp_completed() returns trigger
language plpgsql as $$
begin
  if new.status = 'completed' and (tg_op = 'INSERT' or old.status is distinct from 'completed') then
    new.completed_at := coalesce(new.completed_at, now());
  elsif new.status <> 'completed' then
    new.completed_at := null;
  end if;
  return new;
end $$;
create or replace trigger orders_completed_at before insert or update on orders
  for each row execute function orders_stamp_completed();

-- Atomic create / update of an order with its items.
-- Called by the server (service role) only. All prices are computed and
-- validated server-side before reaching this function.
create or replace function admin_save_order(p_order_id uuid, p_order jsonb, p_items jsonb)
returns uuid
language plpgsql
as $$
declare
  v_id uuid;
  v_item jsonb;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'An order needs at least one item';
  end if;

  if p_order_id is null then
    insert into orders (customer_id, status, payment_method, subtotal, discount_percent,
                        discount_source, discount_amount, total, yen_total, notes,
                        transaction_at, created_by)
    values ((p_order->>'customer_id')::uuid,
            (p_order->>'status')::order_status,
            (p_order->>'payment_method')::payment_method,
            (p_order->>'subtotal')::int,
            (p_order->>'discount_percent')::numeric,
            p_order->>'discount_source',
            (p_order->>'discount_amount')::int,
            (p_order->>'total')::int,
            (p_order->>'yen_total')::bigint,
            coalesce(p_order->>'notes', ''),
            coalesce((p_order->>'transaction_at')::timestamptz, now()),
            p_order->>'created_by')
    returning id into v_id;
  else
    update orders set
      customer_id      = (p_order->>'customer_id')::uuid,
      status           = (p_order->>'status')::order_status,
      payment_method   = (p_order->>'payment_method')::payment_method,
      subtotal         = (p_order->>'subtotal')::int,
      discount_percent = (p_order->>'discount_percent')::numeric,
      discount_source  = p_order->>'discount_source',
      discount_amount  = (p_order->>'discount_amount')::int,
      total            = (p_order->>'total')::int,
      yen_total        = (p_order->>'yen_total')::bigint,
      notes            = coalesce(p_order->>'notes', ''),
      transaction_at   = coalesce((p_order->>'transaction_at')::timestamptz, transaction_at)
    where id = p_order_id
    returning id into v_id;

    if v_id is null then
      raise exception 'Order not found';
    end if;
    delete from order_items where order_id = v_id;
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    insert into order_items (order_id, product_id, product_name, category_name,
                             unit_price, quantity, yen_amount, line_total)
    values (v_id,
            nullif(v_item->>'product_id', '')::uuid,
            v_item->>'product_name',
            coalesce(v_item->>'category_name', ''),
            (v_item->>'unit_price')::int,
            (v_item->>'quantity')::int,
            coalesce((v_item->>'yen_amount')::bigint, 0),
            (v_item->>'line_total')::int);
  end loop;

  return v_id;
end $$;

-- ---------------------------------------------------------------------
-- Customer statistics (derived from COMPLETED orders only)
-- Ranks + discounts are computed from these numbers in src/lib/ranks.ts,
-- so they update automatically the moment an order is marked completed.
-- ---------------------------------------------------------------------
create or replace view customer_stats with (security_invoker = true) as
select
  c.*,
  coalesce(s.completed_orders, 0)::int   as completed_orders,
  coalesce(s.total_spent, 0)::bigint     as total_spent,
  coalesce(s.total_yen, 0)::bigint       as total_yen,
  s.first_purchase_at,
  s.last_purchase_at
from customers c
left join (
  select customer_id,
         count(*)            as completed_orders,
         sum(total)          as total_spent,
         sum(yen_total)      as total_yen,
         min(transaction_at) as first_purchase_at,
         max(transaction_at) as last_purchase_at
  from orders
  where status = 'completed'
  group by customer_id
) s on s.customer_id = c.id;

-- ---------------------------------------------------------------------
-- Public team page
-- ---------------------------------------------------------------------
create table if not exists staff_members (
  id               uuid primary key default gen_random_uuid(),
  display_name     text not null check (char_length(display_name) between 1 and 40),
  position         text not null default 'Staff' check (char_length(position) between 1 and 40),
  is_owner         boolean not null default false,
  discord_id       text check (discord_id is null or discord_id ~ '^[0-9]{15,21}$'),
  discord_username text check (discord_username is null or char_length(discord_username) <= 40),
  avatar_url       text check (avatar_url is null or avatar_url ~ '^https?://'),
  description      text not null default '' check (char_length(description) <= 280),
  sort_order       integer not null default 0,
  is_visible       boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create or replace trigger staff_members_updated_at before update on staff_members
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------
-- Testimonials (entered by admins from real customer feedback)
-- ---------------------------------------------------------------------
create table if not exists testimonials (
  id           uuid primary key default gen_random_uuid(),
  author_name  text not null check (char_length(author_name) between 1 and 40),
  customer_id  uuid references customers(id) on delete set null,
  content      text not null check (char_length(content) between 1 and 400),
  rating       smallint check (rating is null or rating between 1 and 5),
  is_published boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create or replace trigger testimonials_updated_at before update on testimonials
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------
-- Admin access (owners come from the OWNER_DISCORD_IDS env var and
-- cannot be created or removed here)
-- ---------------------------------------------------------------------
create table if not exists admin_users (
  discord_id   text primary key check (discord_id ~ '^[0-9]{15,21}$'),
  display_name text not null check (char_length(display_name) between 1 and 40),
  role         admin_role not null,
  permissions  text[] not null default '{}',
  is_active    boolean not null default true,
  added_by     text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create or replace trigger admin_users_updated_at before update on admin_users
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------
-- Activity log — append-only
-- ---------------------------------------------------------------------
create table if not exists activity_logs (
  id               bigint generated always as identity primary key,
  action           text not null check (char_length(action) between 1 and 60),
  actor_discord_id text,
  actor_name       text,
  entity_type      text check (entity_type in ('order', 'customer', 'product', 'category', 'staff', 'testimonial', 'admin', 'system')),
  entity_id        text,
  entity_label     text,
  before           jsonb,
  after            jsonb,
  created_at       timestamptz not null default now()
);
create index if not exists activity_logs_time_idx on activity_logs(created_at desc);
create index if not exists activity_logs_entity_idx on activity_logs(entity_type, entity_id);
create index if not exists activity_logs_action_idx on activity_logs(action);

create or replace function activity_logs_immutable() returns trigger
language plpgsql as $$
begin
  raise exception 'activity_logs is append-only (% blocked)', tg_op;
end $$;
create or replace trigger activity_logs_no_update before update or delete on activity_logs
  for each row execute function activity_logs_immutable();
create or replace trigger activity_logs_no_truncate before truncate on activity_logs
  for each statement execute function activity_logs_immutable();

-- ---------------------------------------------------------------------
-- Public aggregate functions (no personal data beyond leaderboard names)
-- ---------------------------------------------------------------------
create or replace function public_stats()
returns table (total_customers bigint, completed_orders bigint, total_yen bigint, total_robux bigint)
language sql stable security definer set search_path = public as $$
  select
    (select count(distinct customer_id) from orders where status = 'completed'),
    (select count(*) from orders where status = 'completed'),
    (select coalesce(sum(yen_total), 0)::bigint from orders where status = 'completed'),
    (select coalesce(sum(total), 0)::bigint from orders where status = 'completed');
$$;

create or replace function public_leaderboard(p_limit int default 25)
returns table (rank_position bigint, roblox_username text, roblox_user_id bigint,
               completed_orders int, total_spent bigint)
language sql stable security definer set search_path = public as $$
  select row_number() over (order by s.total_spent desc, s.completed_orders desc, s.first_purchase_at asc),
         s.roblox_username, s.roblox_user_id, s.completed_orders, s.total_spent
  from customer_stats s
  where s.completed_orders > 0 and not s.hide_from_leaderboard
  order by s.total_spent desc, s.completed_orders desc, s.first_purchase_at asc
  limit least(greatest(p_limit, 1), 100);
$$;

-- ---------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------
alter table categories     enable row level security;
alter table products       enable row level security;
alter table customers      enable row level security;
alter table orders         enable row level security;
alter table order_items    enable row level security;
alter table staff_members  enable row level security;
alter table testimonials   enable row level security;
alter table admin_users    enable row level security;
alter table activity_logs  enable row level security;

drop policy if exists "public read categories" on categories;
create policy "public read categories" on categories for select to anon, authenticated using (true);

drop policy if exists "public read products" on products;
create policy "public read products" on products for select to anon, authenticated using (true);

drop policy if exists "public read visible staff" on staff_members;
create policy "public read visible staff" on staff_members for select to anon, authenticated using (is_visible);

drop policy if exists "public read published testimonials" on testimonials;
create policy "public read published testimonials" on testimonials for select to anon, authenticated using (is_published);

-- customers, orders, order_items, admin_users, activity_logs: no policies =>
-- no access for anon/authenticated. Only the service role (server) can touch them.
revoke all on customers, orders, order_items, admin_users, activity_logs from anon, authenticated;
revoke all on customer_stats from anon, authenticated;

revoke all on function public_stats() from public;
revoke all on function public_leaderboard(int) from public;
grant execute on function public_stats() to anon, authenticated, service_role;
grant execute on function public_leaderboard(int) to anon, authenticated, service_role;

revoke all on function admin_save_order(uuid, jsonb, jsonb) from public;
grant execute on function admin_save_order(uuid, jsonb, jsonb) to service_role;

-- ---------------------------------------------------------------------
-- Storage bucket for product images / staff avatars (public read).
-- Uploads go through the server with the service role key.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;
