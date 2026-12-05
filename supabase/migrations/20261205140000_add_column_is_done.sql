-- Let a column be marked as "done" (issue #13).
--
-- Cards in a done column are finished, so the app stops showing their due
-- dates as overdue or due soon. Every existing column starts as not done,
-- so nothing changes until a user switches a column on.
--
-- Safe to run on a live database: it only adds a column with a default.
-- The existing RLS policies on public.columns already cover it.

alter table public.columns
  add column if not exists is_done boolean not null default false;
