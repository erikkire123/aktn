-- =====================================================================
-- AKTN STORE — catalogue + team seed (exact launch prices)
-- Safe to run once on a fresh database. No customers / orders / stats are
-- seeded: every public number on the site comes from real orders.
-- Prices are Gamepass prices (already include the 30% Roblox surcharge).
-- =====================================================================

insert into categories (slug, name, description, sort_order) values
  ('yen',             'Yen',             'In-game Yen for Revengers X.', 1),
  ('fall-crates',     'Fall Crates',     'Unobtainable — no longer available in-game.', 2),
  ('release-crates',  'Release Crates',  'Release crates in bulk.', 3),
  ('series-2-crates', 'Series 2 Crates', 'Series 2 crates in bulk.', 4),
  ('series-1-crates', 'Series 1 Crates', 'Series 1 crates in bulk.', 5),
  ('exclusive-items', 'Exclusive Items', 'Rare and exclusive Revengers X items.', 6)
on conflict (slug) do nothing;

-- Yen
insert into products (category_id, group_name, name, description, price, bundle_size, yen_amount, featured, sort_order)
select c.id, 'Yen', v.name, v.descr, v.price, 1, v.yen, v.featured, v.sort
from categories c,
(values
  ('1k ¥',   '1,000 Yen delivered in-game.',     3,    1000::bigint,    false, 1),
  ('10k ¥',  '10,000 Yen delivered in-game.',    25,   10000::bigint,   false, 2),
  ('100k ¥', '100,000 Yen delivered in-game.',   195,  100000::bigint,  false, 3),
  ('1m ¥',   '1,000,000 Yen delivered in-game.', 1700, 1000000::bigint, true,  4),
  ('2.5m ¥', '2,500,000 Yen delivered in-game.', 3250, 2500000::bigint, false, 5)
) as v(name, descr, price, yen, featured, sort)
where c.slug = 'yen';

-- Crates (four tiers each)
insert into products (category_id, group_name, name, description, price, bundle_size, featured, sort_order)
select c.id, v.grp, v.grp || ' ×' || to_char(v.qty, 'FM9,999'), v.descr, v.price, v.qty, v.featured, v.sort
from categories c
join (values
  ('fall-crates',     'Fall Crate',     'Unobtainable crate — no longer available in-game.', 1,    5,    true,  1),
  ('fall-crates',     'Fall Crate',     'Unobtainable crate — no longer available in-game.', 10,   35,   true,  2),
  ('fall-crates',     'Fall Crate',     'Unobtainable crate — no longer available in-game.', 100,  300,  true,  3),
  ('fall-crates',     'Fall Crate',     'Unobtainable crate — no longer available in-game.', 1000, 2500, true,  4),
  ('release-crates',  'Release Crate',  'Release crates, delivered in-game.',                1,    3,    false, 1),
  ('release-crates',  'Release Crate',  'Release crates, delivered in-game.',                10,   23,   false, 2),
  ('release-crates',  'Release Crate',  'Release crates, delivered in-game.',                100,  200,  false, 3),
  ('release-crates',  'Release Crate',  'Release crates, delivered in-game.',                1000, 1700, false, 4),
  ('series-2-crates', 'Series 2 Crate', 'Series 2 crates, delivered in-game.',               1,    3,    false, 1),
  ('series-2-crates', 'Series 2 Crate', 'Series 2 crates, delivered in-game.',               10,   20,   false, 2),
  ('series-2-crates', 'Series 2 Crate', 'Series 2 crates, delivered in-game.',               100,  175,  false, 3),
  ('series-2-crates', 'Series 2 Crate', 'Series 2 crates, delivered in-game.',               1000, 1450, false, 4),
  ('series-1-crates', 'Series 1 Crate', 'Series 1 crates, delivered in-game.',               1,    3,    false, 1),
  ('series-1-crates', 'Series 1 Crate', 'Series 1 crates, delivered in-game.',               10,   20,   false, 2),
  ('series-1-crates', 'Series 1 Crate', 'Series 1 crates, delivered in-game.',               100,  175,  false, 3),
  ('series-1-crates', 'Series 1 Crate', 'Series 1 crates, delivered in-game.',               1000, 1450, false, 4)
) as v(slug, grp, descr, qty, price, featured, sort) on v.slug = c.slug;

-- Exclusive items
insert into products (category_id, name, description, price, featured, sort_order)
select c.id, v.name, 'Exclusive Revengers X item.', v.price, v.featured, v.sort
from categories c,
(values
  ('Elf Ears',       250,  false, 1),
  ('Headless',       800,  true,  2),
  ('Brass Knuckles', 325,  false, 3),
  ('Glowing Chains', 650,  false, 4),
  ('Alucard Outfit', 325,  false, 5),
  ('Broly',          650,  false, 6),
  ('Chris Grip',     325,  false, 7),
  ('Senju Outfit',   325,  false, 8),
  ('Mai Sakurajima', 1000, false, 9),
  ('Hakari Aura',    2000, true,  10)
) as v(name, price, featured, sort)
where c.slug = 'exclusive-items';

-- Team
insert into staff_members (display_name, position, is_owner, discord_id, sort_order) values
  ('AKTN',        'Owner', true,  '1224620984678613043', 0),
  ('Eric',        'Staff', false, '1147961039267311698', 1),
  ('Amon',        'Staff', false, '1187021619101704253', 2),
  ('𝙈𝙟ö𝙡𝙣𝙞𝙧', 'Staff', false, '1134895761725870133', 3);
