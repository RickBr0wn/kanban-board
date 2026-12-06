-- Save card and column positions without ever creating rows.
--
-- Moves used to be saved with an upsert ("update this row, or insert it if
-- it's missing"). A tab showing an old copy of the board could then bring
-- back a card or column that was deleted on another device. These functions
-- only update rows that still exist; ids that are gone are skipped.
--
-- Both run as the signed-in user (security invoker), so the existing RLS
-- policies decide which rows they can touch, and a card can only be moved
-- into a column that is yours.
--
-- Safe to run on a live database: it only adds functions, which the old app
-- code never calls. Run this BEFORE deploying the code that calls them.

-- Puts the given cards in `p_column_id`, in the order listed (0, 1, 2, ...).
create or replace function public.set_card_positions(p_column_id uuid, p_card_ids uuid[])
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.cards as c
  set column_id = p_column_id,
      "order"   = t.position - 1
  from unnest(p_card_ids) with ordinality as t(id, position)
  where c.id = t.id;
$$;

-- Orders the given columns of `p_board_id` as listed (0, 1, 2, ...).
create or replace function public.set_column_positions(p_board_id uuid, p_column_ids uuid[])
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.columns as c
  set "order" = t.position - 1
  from unnest(p_column_ids) with ordinality as t(id, position)
  where c.id = t.id
    and c.board_id = p_board_id;
$$;
