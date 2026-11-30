-- =====================================================================
-- AKTN STORE — update 7: automatic invite sync from Discord
-- Run once in the Supabase SQL editor (safe to re-run).
-- =====================================================================

alter table invites add column if not exists invite_code text check (invite_code is null or char_length(invite_code) <= 64);

alter table invites drop constraint if exists invites_source_check;
alter table invites add constraint invites_source_check check (source in ('manual', 'import', 'bot', 'discord'));
