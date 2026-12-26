-- Execute once in the Supabase SQL Editor for the library.
begin;
create table if not exists public.reader_data (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_key text not null check (length(item_key) between 1 and 128),
  item_value text check (item_value is null or octet_length(item_value) <= 1048576),
  updated_at timestamptz not null default now(),
  primary key (user_id, item_key)
);
alter table public.reader_data enable row level security;
revoke all on public.reader_data from public, anon, authenticated;
grant select, insert, update, delete on public.reader_data to authenticated;
drop policy if exists "Only the reader may access their data" on public.reader_data;
create policy "Only the reader may access their data"
  on public.reader_data for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
commit;
