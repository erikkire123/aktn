-- =====================================================================
-- AKTN STORE — update 2: Gamepass links per product
-- Run once in the Supabase SQL editor (safe to re-run).
-- =====================================================================

alter table products add column if not exists gamepass_url text;

-- Only allow real Roblox links, so a typo can't send customers somewhere else.
alter table products drop constraint if exists products_gamepass_url_check;
alter table products add constraint products_gamepass_url_check
  check (gamepass_url is null or gamepass_url ~* '^https://(www\.)?roblox\.com/');
