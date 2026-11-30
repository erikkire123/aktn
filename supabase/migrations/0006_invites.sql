-- =====================================================================
-- AKTN STORE — update 6: invite rewards tracker (staff only)
--   * invites: who invited who, Yen reward per invite (snapshot), status
--   * invite_redemptions: when an inviter cashed in, which invites, how much
-- Run once in the Supabase SQL editor (safe to re-run).
-- =====================================================================

do $$ begin
  create type invite_status as enum ('valid', 'fake', 'left');
exception when duplicate_object then null; end $$;

create table if not exists invite_redemptions (
  id            uuid primary key default gen_random_uuid(),
  inviter_id    text not null check (inviter_id ~ '^[0-9]{15,21}$'),
  inviter_name  text not null default '',
  yen           bigint not null check (yen >= 0),
  invites_count integer not null check (invites_count > 0),
  notes         text not null default '' check (char_length(notes) <= 1000),
  created_by    text,
  created_by_name text,
  created_at    timestamptz not null default now()
);
create index if not exists invite_redemptions_inviter_idx on invite_redemptions(inviter_id, created_at desc);

create table if not exists invites (
  id            uuid primary key default gen_random_uuid(),
  inviter_id    text not null check (inviter_id ~ '^[0-9]{15,21}$'),
  inviter_name  text not null default '' check (char_length(inviter_name) <= 64),
  invited_id    text not null unique check (invited_id ~ '^[0-9]{15,21}$'),  -- a member is only ever invited once
  invited_name  text not null default '' check (char_length(invited_name) <= 64),
  joined_at     timestamptz,
  status        invite_status not null default 'valid',
  reward_yen    bigint not null default 0 check (reward_yen >= 0),        -- Yen earned for this invite (set when recorded)
  redemption_id uuid references invite_redemptions(id) on delete set null,
  source        text not null default 'manual' check (source in ('manual', 'import', 'bot')),
  notes         text not null default '' check (char_length(notes) <= 1000),
  created_by    text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint invites_not_self check (inviter_id <> invited_id)
);
create index if not exists invites_inviter_idx on invites(inviter_id);
create index if not exists invites_redemption_idx on invites(redemption_id);
create or replace trigger invites_updated_at before update on invites
  for each row execute function set_updated_at();

-- A redeemed invite can't be switched to fake/left without undoing the redemption first.
create or replace function invites_guard_redeemed() returns trigger
language plpgsql as $$
begin
  if old.redemption_id is not null and new.redemption_id is not null and new.status <> 'valid' then
    raise exception 'This invite was already redeemed — undo the redemption first';
  end if;
  return new;
end $$;
create or replace trigger invites_guard before update on invites
  for each row execute function invites_guard_redeemed();

-- Per-inviter totals
create or replace view inviter_stats with (security_invoker = true) as
select
  inviter_id,
  (array_agg(inviter_name order by created_at desc))[1]                        as inviter_name,
  count(*) filter (where status = 'valid')::int                                as valid_invites,
  count(*) filter (where status = 'fake')::int                                 as fake_invites,
  count(*) filter (where status = 'left')::int                                 as left_invites,
  coalesce(sum(reward_yen) filter (where status = 'valid'), 0)::bigint         as earned_yen,
  coalesce(sum(reward_yen) filter (where status = 'valid' and redemption_id is not null), 0)::bigint as redeemed_yen,
  coalesce(sum(reward_yen) filter (where status = 'valid' and redemption_id is null), 0)::bigint     as owed_yen,
  count(*) filter (where status = 'valid' and redemption_id is null)::int      as unredeemed_invites,
  max(coalesce(joined_at, created_at))                                         as last_invite_at
from invites
group by inviter_id;

-- Atomically redeem a set of an inviter's unredeemed valid invites.
create or replace function admin_redeem_invites(p_inviter text, p_invite_ids uuid[], p_notes text, p_by text, p_by_name text)
returns uuid
language plpgsql
as $$
declare
  v_id uuid;
  v_yen bigint;
  v_count int;
  v_name text;
begin
  -- lock the rows first so two staff can't redeem the same invites at once
  perform 1 from invites
   where id = any(p_invite_ids) and inviter_id = p_inviter and status = 'valid' and redemption_id is null
   for update;

  select coalesce(sum(reward_yen), 0), count(*), max(inviter_name)
    into v_yen, v_count, v_name
    from invites
   where id = any(p_invite_ids) and inviter_id = p_inviter and status = 'valid' and redemption_id is null;

  if v_count = 0 then
    raise exception 'Nothing to redeem — those invites are already redeemed or not valid';
  end if;

  insert into invite_redemptions (inviter_id, inviter_name, yen, invites_count, notes, created_by, created_by_name)
  values (p_inviter, coalesce(v_name, ''), v_yen, v_count, coalesce(p_notes, ''), p_by, p_by_name)
  returning id into v_id;

  update invites set redemption_id = v_id
   where id = any(p_invite_ids) and inviter_id = p_inviter and status = 'valid' and redemption_id is null;

  return v_id;
end $$;

alter table invites enable row level security;
alter table invite_redemptions enable row level security;
revoke all on invites, invite_redemptions from anon, authenticated;
revoke all on inviter_stats from anon, authenticated;
revoke all on function admin_redeem_invites(text, uuid[], text, text, text) from public;
grant execute on function admin_redeem_invites(text, uuid[], text, text, text) to service_role;

-- New activity-log entity type
alter table activity_logs drop constraint if exists activity_logs_entity_type_check;
alter table activity_logs add constraint activity_logs_entity_type_check
  check (entity_type in ('order', 'customer', 'product', 'category', 'staff', 'testimonial', 'admin', 'system', 'settings', 'invite'));

-- Default reward: 0 Yen per invite until set in the panel
insert into store_settings (key, value) values ('invite_reward_yen', '0'::jsonb) on conflict (key) do nothing;
