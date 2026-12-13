-- Down – Datenbank für Konten, Sync, Freunde und Foto-Beiträge (Supabase / PostgreSQL)
-- Einmal im Supabase-Dashboard unter „SQL Editor“ komplett ausführen.

-- ---------- Tabellen ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default '',
  code text not null unique default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8)),
  snapshot jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.user_data (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null default '{}'::jsonb,
  rev bigint not null default 1,
  updated_at timestamptz not null default now()
);

create table if not exists public.friendships (
  user_id uuid not null references auth.users on delete cascade,
  friend_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

create table if not exists public.posts (
  id text primary key,
  user_id uuid not null references auth.users on delete cascade,
  workout_id text,
  text text not null default '' check (char_length(text) <= 500),
  photo text,
  stats jsonb,
  created_at timestamptz not null default now()
);
create index if not exists posts_user_created on public.posts (user_id, created_at desc);

-- Zugriff über die App-Schnittstelle (nur angemeldete Nutzer; die Zeilen-Sicherheit unten filtert)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.user_data, public.posts to authenticated;
grant select on public.friendships to authenticated;
revoke all on public.profiles, public.user_data, public.friendships, public.posts from anon;

-- ---------- Zeilen-Sicherheit: jeder sieht nur Eigenes und das seiner Freunde ----------
alter table public.profiles enable row level security;
alter table public.user_data enable row level security;
alter table public.friendships enable row level security;
alter table public.posts enable row level security;

create or replace function public.is_friend(other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from friendships where user_id = auth.uid() and friend_id = other);
$$;

drop policy if exists "profil lesen" on public.profiles;
create policy "profil lesen" on public.profiles for select using (id = auth.uid() or public.is_friend(id));
drop policy if exists "profil anlegen" on public.profiles;
create policy "profil anlegen" on public.profiles for insert with check (id = auth.uid());
drop policy if exists "profil ändern" on public.profiles;
create policy "profil ändern" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "eigene daten" on public.user_data;
create policy "eigene daten" on public.user_data for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "eigene freunde lesen" on public.friendships;
create policy "eigene freunde lesen" on public.friendships for select using (user_id = auth.uid());

drop policy if exists "beiträge lesen" on public.posts;
create policy "beiträge lesen" on public.posts for select using (user_id = auth.uid() or public.is_friend(user_id));
drop policy if exists "beiträge schreiben" on public.posts;
create policy "beiträge schreiben" on public.posts for insert with check (user_id = auth.uid());
drop policy if exists "beiträge ändern" on public.posts;
create policy "beiträge ändern" on public.posts for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "beiträge löschen" on public.posts;
create policy "beiträge löschen" on public.posts for delete using (user_id = auth.uid());

-- ---------- Funktionen für Freunde ----------
-- Freund per Code hinzufügen (beidseitig, wie eine Freundschaft im Gym)
create or replace function public.add_friend(friend_code text) returns json
language plpgsql security definer set search_path = public as $$
declare other profiles;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select * into other from profiles where code = upper(trim(friend_code));
  if other.id is null then raise exception 'Code nicht gefunden' using errcode = 'P0002'; end if;
  if other.id = auth.uid() then raise exception 'Das ist dein eigener Code'; end if;
  insert into friendships (user_id, friend_id) values (auth.uid(), other.id), (other.id, auth.uid()) on conflict do nothing;
  return json_build_object('id', other.id, 'name', other.name, 'code', other.code, 'snapshot', other.snapshot, 'updated_at', other.updated_at);
end $$;

create or replace function public.remove_friend(fid uuid) returns void
language sql security definer set search_path = public as $$
  delete from friendships where (user_id = auth.uid() and friend_id = fid) or (user_id = fid and friend_id = auth.uid());
$$;

create or replace function public.get_friends() returns setof json
language sql stable security definer set search_path = public as $$
  select json_build_object('id', p.id, 'name', p.name, 'code', p.code, 'snapshot', p.snapshot, 'updated_at', p.updated_at)
  from friendships f join profiles p on p.id = f.friend_id where f.user_id = auth.uid();
$$;

create or replace function public.friend_feed(since timestamptz) returns setof json
language sql stable security definer set search_path = public as $$
  select json_build_object('id', po.id, 'user_id', po.user_id, 'name', pr.name, 'text', po.text, 'photo', po.photo,
                           'stats', po.stats, 'created_at', po.created_at)
  from posts po join profiles pr on pr.id = po.user_id
  where po.created_at >= since and po.user_id in (select friend_id from friendships where user_id = auth.uid())
  order by po.created_at desc limit 100;
$$;

revoke all on function public.add_friend(text), public.remove_friend(uuid), public.get_friends(), public.friend_feed(timestamptz) from public, anon;
revoke all on function public.is_friend(uuid) from public, anon;
grant execute on function public.is_friend(uuid) to authenticated;
grant execute on function public.add_friend(text), public.remove_friend(uuid), public.get_friends(), public.friend_feed(timestamptz) to authenticated;

-- ---------- Fotos (privat; nur du und deine Freunde) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 3145728, array['image/jpeg'])
on conflict (id) do nothing;

drop policy if exists "fotos hochladen" on storage.objects;
create policy "fotos hochladen" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "fotos ersetzen" on storage.objects;
create policy "fotos ersetzen" on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "fotos löschen" on storage.objects;
create policy "fotos löschen" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "fotos ansehen" on storage.objects;
create policy "fotos ansehen" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and ((storage.foldername(name))[1] = auth.uid()::text
         or public.is_friend(((storage.foldername(name))[1])::uuid)));
