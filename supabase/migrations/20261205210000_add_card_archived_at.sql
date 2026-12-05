-- Let a card be archived: hidden from the board but kept (issue #11).
--
-- archived_at is null for a card on the board, and holds the time it was
-- archived otherwise. Archived cards stay in their column (column_id is
-- unchanged), so restoring one puts it back where it came from, and deleting
-- the column still deletes them (on delete cascade).
--
-- Every existing card starts on the board.
--
-- Safe to run on a live database: it only adds a nullable column, and the
-- old app code never asks for it. Run this BEFORE deploying the code that
-- reads it. The existing RLS policy on public.cards covers it.

alter table public.cards
  add column if not exists archived_at timestamptz;
