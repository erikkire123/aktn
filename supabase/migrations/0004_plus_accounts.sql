-- =====================================================================
-- AKTN STORE — update 3
--   * "Roblox Premium" is now "Roblox Plus"
--   * Robux revenue is no longer exposed publicly
--   * store_settings (e.g. which Discord roles show on customer profiles)
-- Run once in the Supabase SQL editor (safe to re-run).
-- =====================================================================

-- 1. Premium → Plus (existing orders are converted automatically)
do $$ begin
  if exists (select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid
             where t.typname = 'payment_method' and e.enumlabel = 'premium') then
    alter type payment_method rename value 'premium' to 'plus';
  end if;
end $$;

-- 2. Public stats without Robux revenue
drop function if exists public_stats();
create function public_stats()
returns table (total_customers bigint, completed_orders bigint, total_yen bigint)
language sql stable security definer set search_path = public as $$
  select
    (select count(distinct customer_id) from orders where status = 'completed'),
    (select count(*) from orders where status = 'completed'),
    (select coalesce(sum(yen_total), 0)::bigint from orders where status = 'completed');
$$;
revoke all on function public_stats() from public;
grant execute on function public_stats() to anon, authenticated, service_role;

-- 3. Settings (server-only)
create table if not exists store_settings (
  key        text primary key check (key ~ '^[a-z0-9_]{1,60}$'),
  value      jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by text
);
alter table store_settings enable row level security;
revoke all on store_settings from anon, authenticated;

-- Allow the new log entity type for settings changes
alter table activity_logs drop constraint if exists activity_logs_entity_type_check;
alter table activity_logs add constraint activity_logs_entity_type_check
  check (entity_type in ('order', 'customer', 'product', 'category', 'staff', 'testimonial', 'admin', 'system', 'settings'));
