-- A history for each card: moved, edited, archived, restored (issue #45).
--
-- One row per event. `kind` says what happened and `details` holds the rest,
-- for example {"from": "To Do", "to": "Done"} for a move. Column names are
-- copied in at the time, so the history still reads right after a column is
-- renamed or deleted.
--
-- "Created" is not stored here: every card already has its own created_at.
--
-- Unlike the other tables, id and created_at have defaults. The app never
-- shows an event before it is saved, so the database can fill them in, and
-- its clock puts the events in order.
--
-- Deleting a card deletes its history (on delete cascade).
--
-- Safe to run on a live database: it only adds a new table, which the old app
-- code never asks for. Run this BEFORE deploying the code that uses it.

create table if not exists public.card_activity (
  id         uuid        not null primary key default gen_random_uuid(),
  card_id    uuid        not null references public.cards (id) on delete cascade,
  kind       text        not null check (kind in ('moved', 'edited', 'archived', 'restored')),
  details    jsonb       not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Every read asks for one card's history, newest first.
create index if not exists card_activity_card_id_created_at_idx
  on public.card_activity (card_id, created_at desc);

-- Row Level Security --------------------------------------------------------
-- An event is yours if its card is yours (card -> column -> board -> you).
-- There are policies to read and to add, but none to change or delete, so
-- the history can only grow: nobody can rewrite it from the app.

alter table public.card_activity enable row level security;

create policy "users read own card activity"
  on public.card_activity
  for select
  to authenticated
  using (
    exists (
      select 1 from public.cards
      join public.columns on columns.id = cards.column_id
      join public.boards  on boards.id  = columns.board_id
      where cards.id = card_activity.card_id
        and boards.user_id = (select auth.uid())
    )
  );

create policy "users add own card activity"
  on public.card_activity
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.cards
      join public.columns on columns.id = cards.column_id
      join public.boards  on boards.id  = columns.board_id
      where cards.id = card_activity.card_id
        and boards.user_id = (select auth.uid())
    )
  );
