-- Initial schema for the Kanban board.
--
-- This recreates the tables and Row Level Security (RLS) policies that were
-- first set up by hand in the Supabase dashboard. It was written from a dump
-- of the live database, so running it on an empty project gives the same setup.
--
-- Ownership chain: a board belongs to a user, a column belongs to a board,
-- a card belongs to a column. Deleting a parent deletes its children.
--
-- Note: ids and created_at have no defaults. The app generates both in the
-- browser (crypto.randomUUID and new Date) so it can show changes before the
-- save finishes.

-- Tables ---------------------------------------------------------------------

create table public.boards (
  id         uuid        not null primary key,
  user_id    uuid        not null references auth.users (id) on delete cascade,
  title      text        not null,
  created_at timestamptz not null
);

create table public.columns (
  id       uuid    not null primary key,
  board_id uuid    not null references public.boards (id) on delete cascade,
  title    text    not null,
  "order"  integer not null default 0
);

create table public.cards (
  id          uuid        not null primary key,
  column_id   uuid        not null references public.columns (id) on delete cascade,
  title       text        not null,
  description text,
  due_date    date,
  priority    text        check (priority in ('low', 'medium', 'high', 'critical')),
  labels      text[]      default '{}'::text[],
  "order"     integer     not null default 0,
  created_at  timestamptz not null
);

-- Row Level Security -----------------------------------------------------------
-- With RLS on, a table returns no rows and accepts no writes unless a policy
-- allows it. Each policy below lets a signed-in user do anything (select,
-- insert, update, delete) to their own rows and nothing to anyone else's.
-- auth.uid() is the id of the signed-in user, or null for a signed-out visitor.

alter table public.boards  enable row level security;
alter table public.columns enable row level security;
alter table public.cards   enable row level security;

-- A board is yours if its user_id is you.
create policy "users manage own boards"
  on public.boards
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- A column is yours if the board it sits on is yours.
create policy "users manage own columns"
  on public.columns
  for all
  using (
    exists (
      select 1 from public.boards
      where boards.id = columns.board_id
        and boards.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.boards
      where boards.id = columns.board_id
        and boards.user_id = auth.uid()
    )
  );

-- A card is yours if its column sits on a board that is yours.
create policy "users manage own cards"
  on public.cards
  for all
  using (
    exists (
      select 1 from public.columns
      join public.boards on boards.id = columns.board_id
      where columns.id = cards.column_id
        and boards.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.columns
      join public.boards on boards.id = columns.board_id
      where columns.id = cards.column_id
        and boards.user_id = auth.uid()
    )
  );
