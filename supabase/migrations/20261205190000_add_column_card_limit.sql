-- Let a column have an optional maximum number of cards (issue #14).
--
-- A "work in progress" limit: e.g. In Progress may hold at most 3 cards.
-- The app only warns when a column is full or over its limit; it never stops
-- a card being added. Null means "no limit", which is where every existing
-- column starts, so nothing changes until a user sets one.
--
-- Safe to run on a live database: it only adds a nullable column. The old app
-- code never asks for it, so it keeps working. Run this BEFORE deploying the
-- code that reads it. The existing RLS policies on public.columns cover it.

alter table public.columns
  add column if not exists card_limit integer
    check (card_limit is null or card_limit > 0);
