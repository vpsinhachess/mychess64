-- MyChess64 Pairing - run ONCE in Supabase: SQL Editor > New query > paste > Run.
-- Safe to run again (uses IF NOT EXISTS / OR REPLACE).

create table if not exists public.tournaments(          -- PRIVATE working copy (owner only)
  id text primary key check (id ~ '^CT-[A-HJ-NP-Z2-9]{6}$'),
  owner uuid not null default auth.uid() references auth.users(id) on delete restrict,
  data jsonb not null,
  rev int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());

create table if not exists public.published(            -- PUBLIC permanent archive (anyone can read, nobody can delete)
  id text primary key references public.tournaments(id) on delete restrict,
  name text not null default '',
  venue text not null default '',
  data jsonb not null,
  first_published timestamptz not null default now(),
  updated_at timestamptz not null default now());
create index if not exists published_updated_idx on public.published(updated_at desc);

create table if not exists public.published_history(    -- every published version, kept for ever (audit trail)
  n bigserial primary key,
  id text not null,
  data jsonb not null,
  at timestamptz not null default now());

alter table public.tournaments        enable row level security;
alter table public.published          enable row level security;
alter table public.published_history  enable row level security;

revoke all on public.tournaments, public.published, public.published_history from anon, authenticated;
grant select on public.published to anon, authenticated;
grant select, insert, update, delete on public.tournaments to authenticated;

drop policy if exists t_sel on public.tournaments;
drop policy if exists t_ins on public.tournaments;
drop policy if exists t_upd on public.tournaments;
drop policy if exists t_del on public.tournaments;
drop policy if exists p_sel on public.published;
create policy t_sel on public.tournaments for select to authenticated using (owner = auth.uid());
create policy t_ins on public.tournaments for insert to authenticated with check (owner = auth.uid());
create policy t_upd on public.tournaments for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy t_del on public.tournaments for delete to authenticated using (owner = auth.uid());  -- blocked by FK once published
create policy p_sel on public.published   for select to anon, authenticated using (true);
-- no insert/update/delete policy on published or published_history: only publish_tournament() can write them.

create or replace function public.publish_tournament(tid text, pub jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists (select 1 from tournaments where id = tid and owner = auth.uid()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if jsonb_typeof(pub->'rounds') is distinct from 'array' or jsonb_typeof(pub->'ps') is distinct from 'array' then
    raise exception 'invalid tournament data' using errcode = '22023';
  end if;
  insert into published(id, name, venue, data)
  values (tid, left(coalesce(pub->>'name',''),120), left(coalesce(pub->'det'->>'venue',''),120), pub)
  on conflict (id) do update set name = excluded.name, venue = excluded.venue, data = excluded.data, updated_at = now();
  insert into published_history(id, data) values (tid, pub);
end $$;
revoke all on function public.publish_tournament(text, jsonb) from public, anon;
grant execute on function public.publish_tournament(text, jsonb) to authenticated;
