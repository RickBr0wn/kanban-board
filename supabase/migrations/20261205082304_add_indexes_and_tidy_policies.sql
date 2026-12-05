-- Add foreign-key indexes and tidy the RLS policies (issue #20).
--
-- 1. Index every foreign key. Postgres does not do this automatically, but
--    every board load and every RLS check follows these links.
-- 2. Wrap auth.uid() in (select ...) so Postgres works it out once per query
--    instead of once per row.
-- 3. Apply the policies to signed-in users only. Signed-out visitors were
--    already refused (auth.uid() is null for them); now they are refused
--    without the checks running at all.
--
-- The policies are changed in place with ALTER POLICY, so there is never a
-- moment when a table has no policy.

-- Indexes ---------------------------------------------------------------------

create index if not exists boards_user_id_idx   on public.boards  (user_id);
create index if not exists columns_board_id_idx on public.columns (board_id);
create index if not exists cards_column_id_idx  on public.cards   (column_id);

-- Policies --------------------------------------------------------------------

alter policy "users manage own boards"
  on public.boards
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

alter policy "users manage own columns"
  on public.columns
  to authenticated
  using (
    exists (
      select 1 from public.boards
      where boards.id = columns.board_id
        and boards.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.boards
      where boards.id = columns.board_id
        and boards.user_id = (select auth.uid())
    )
  );

alter policy "users manage own cards"
  on public.cards
  to authenticated
  using (
    exists (
      select 1 from public.columns
      join public.boards on boards.id = columns.board_id
      where columns.id = cards.column_id
        and boards.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.columns
      join public.boards on boards.id = columns.board_id
      where columns.id = cards.column_id
        and boards.user_id = (select auth.uid())
    )
  );
