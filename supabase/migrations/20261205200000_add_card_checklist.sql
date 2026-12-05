-- Let a card hold a checklist of subtasks (issue #12).
--
-- The checklist is stored on the card itself as a JSON list, e.g.
--   [{"id": "...", "text": "Write release notes", "done": true}, ...]
-- rather than in its own table. Checklists are small and are always loaded,
-- saved, deleted, exported and imported together with their card, so keeping
-- them inside the card row means none of those paths need a new table,
-- query or RLS policy. The existing policy on public.cards covers it.
--
-- Every existing card starts with an empty checklist.
--
-- Safe to run on a live database: it only adds a column with a default, and
-- the old app code never asks for it. Run this BEFORE deploying the code
-- that reads it.

alter table public.cards
  add column if not exists checklist jsonb not null default '[]'::jsonb
    check (jsonb_typeof(checklist) = 'array');
