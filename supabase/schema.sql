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

-- =====================================================================
-- Down 5.0: öffentlicher Feed, öffentliche Profile, Gruppen, Likes, Push
-- (Kann gefahrlos mehrfach ausgeführt werden.)
-- =====================================================================
alter table public.profiles add column if not exists is_public boolean not null default true;
-- Bisherige Beiträge waren nur für Freunde gedacht und bleiben es; neue sind standardmäßig öffentlich.
alter table public.posts add column if not exists visibility text not null default 'friends';
alter table public.posts alter column visibility set default 'public';
alter table public.posts add column if not exists kind text not null default 'workout';
alter table public.posts add column if not exists detail jsonb;
do $$ begin
  alter table public.posts add constraint posts_visibility_check check (visibility in ('public', 'friends'));
exception when duplicate_object then null; end $$;
create index if not exists posts_public_created on public.posts (created_at desc) where visibility = 'public';

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  code text not null unique default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6)),
  owner uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.group_members (
  group_id uuid not null references public.groups on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create table if not exists public.post_likes (
  post_id text not null references public.posts on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
-- Push-Abos (Erinnerungen & Update-Hinweise). Nur über die Funktionen unten erreichbar.
create table if not exists public.push_subs (
  endpoint text primary key check (endpoint like 'https://%' and char_length(endpoint) < 1000),
  p256dh text not null check (char_length(p256dh) < 200),
  auth text not null check (char_length(auth) < 100),
  user_id uuid references auth.users on delete cascade,
  last_workout timestamptz,
  last_level int not null default 0,
  sent_version text,
  updated_at timestamptz not null default now()
);

grant select on public.groups, public.group_members to authenticated;
grant select, insert, delete on public.post_likes to authenticated;
revoke all on public.groups, public.group_members, public.post_likes, public.push_subs from anon;
revoke all on public.push_subs from authenticated;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.post_likes enable row level security;
alter table public.push_subs enable row level security;

create or replace function public.in_group(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from group_members where group_id = gid and user_id = auth.uid());
$$;
create or replace function public.shares_group(other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from group_members a join group_members b on a.group_id = b.group_id
                 where a.user_id = auth.uid() and b.user_id = other);
$$;
/** Darf ich den Beitrag sehen? Eigene, öffentliche, und die meiner Freunde */
create or replace function public.can_see_post(pid text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from posts where id = pid and (user_id = auth.uid() or visibility = 'public' or is_friend(user_id)));
$$;

drop policy if exists "profil lesen" on public.profiles;
create policy "profil lesen" on public.profiles for select
  using (id = auth.uid() or is_public or public.is_friend(id) or public.shares_group(id));
drop policy if exists "beiträge lesen" on public.posts;
create policy "beiträge lesen" on public.posts for select
  using (user_id = auth.uid() or visibility = 'public' or public.is_friend(user_id));
drop policy if exists "gruppe lesen" on public.groups;
create policy "gruppe lesen" on public.groups for select using (public.in_group(id));
drop policy if exists "mitglieder lesen" on public.group_members;
create policy "mitglieder lesen" on public.group_members for select using (public.in_group(group_id));
drop policy if exists "likes lesen" on public.post_likes;
create policy "likes lesen" on public.post_likes for select using (public.can_see_post(post_id));
drop policy if exists "like setzen" on public.post_likes;
create policy "like setzen" on public.post_likes for insert with check (user_id = auth.uid() and public.can_see_post(post_id));
drop policy if exists "like löschen" on public.post_likes;
create policy "like löschen" on public.post_likes for delete using (user_id = auth.uid());

-- Öffentliche Fotos: wer einen öffentlichen Beitrag sehen darf, darf auch sein Foto laden
drop policy if exists "fotos ansehen" on storage.objects;
create policy "fotos ansehen" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and ((storage.foldername(name))[1] = auth.uid()::text
         or public.is_friend(((storage.foldername(name))[1])::uuid)
         or exists (select 1 from public.posts p where p.photo = name and p.visibility = 'public')));

-- Beiträge als JSON samt Autor, Likes und ob ich schon geliked habe
create or replace function public.post_json(po posts) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('id', po.id, 'user_id', po.user_id, 'name', pr.name, 'text', po.text, 'photo', po.photo,
    'stats', po.stats, 'detail', po.detail, 'kind', po.kind, 'visibility', po.visibility, 'created_at', po.created_at,
    'likes', (select count(*) from post_likes l where l.post_id = po.id),
    'liked', exists (select 1 from post_likes l where l.post_id = po.id and l.user_id = auth.uid()),
    'friend', is_friend(po.user_id))
  from profiles pr where pr.id = po.user_id;
$$;

-- Feed: öffentlich (alle) oder nur Freunde; Avatare einmal pro Person mitgeliefert
create or replace function public.feed(scope text, before timestamptz default now(), lim int default 30) returns json
language sql stable security definer set search_path = public as $$
  with ps as (
    select po.* from posts po
    where po.created_at < coalesce(before, now())
      and (case when scope = 'friends' then (is_friend(po.user_id) or po.user_id = auth.uid())
                else (po.visibility = 'public' or po.user_id = auth.uid() or is_friend(po.user_id)) end)
    order by po.created_at desc limit least(greatest(lim, 1), 50)
  )
  select json_build_object(
    'posts', coalesce((select json_agg(post_json(ps) order by ps.created_at desc) from ps), '[]'::json),
    'users', coalesce((select json_object_agg(pr.id, json_build_object('name', pr.name, 'a', pr.snapshot->>'a', 'code', pr.code))
                       from profiles pr where pr.id in (select user_id from ps)), '{}'::json));
$$;

-- Profil einer Person (Stand, Beiträge, Freund?) – nur wenn öffentlich, befreundet oder gleiche Gruppe
create or replace function public.profile_of(uid uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare p profiles; can boolean;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select * into p from profiles where id = uid;
  if p.id is null then return null; end if;
  can := p.id = auth.uid() or p.is_public or is_friend(p.id) or shares_group(p.id);
  if not can then return json_build_object('id', p.id, 'name', p.name, 'private', true); end if;
  return json_build_object('id', p.id, 'name', p.name, 'code', p.code, 'snapshot', p.snapshot, 'updated_at', p.updated_at,
    'me', p.id = auth.uid(), 'friend', is_friend(p.id),
    'friends', (select count(*) from friendships where user_id = p.id),
    'posts', coalesce((select json_agg(post_json(x) order by x.created_at desc) from (
       select * from posts where user_id = p.id and (visibility = 'public' or is_friend(p.id) or p.id = auth.uid())
       order by created_at desc limit 30) x), '[]'::json));
end $$;

create or replace function public.add_friend_id(fid uuid) returns json
language plpgsql security definer set search_path = public as $$
declare other profiles;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select * into other from profiles where id = fid and (is_public or shares_group(id));
  if other.id is null then raise exception 'Code nicht gefunden' using errcode = 'P0002'; end if;
  if other.id = auth.uid() then raise exception 'Das ist dein eigener Code'; end if;
  insert into friendships (user_id, friend_id) values (auth.uid(), other.id), (other.id, auth.uid()) on conflict do nothing;
  return json_build_object('id', other.id, 'name', other.name, 'code', other.code, 'snapshot', other.snapshot, 'updated_at', other.updated_at);
end $$;

create or replace function public.toggle_like(pid text) returns json
language plpgsql security definer set search_path = public as $$
declare had boolean;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if not can_see_post(pid) then raise exception 'not_found'; end if;
  delete from post_likes where post_id = pid and user_id = auth.uid() returning true into had;
  if had is null then insert into post_likes (post_id, user_id) values (pid, auth.uid()); end if;
  return json_build_object('liked', had is null, 'likes', (select count(*) from post_likes where post_id = pid));
end $$;

-- Gruppen
create or replace function public.group_json(g groups) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('id', g.id, 'name', g.name, 'code', g.code, 'owner', g.owner, 'created_at', g.created_at,
    'members', coalesce((select json_agg(json_build_object('id', pr.id, 'name', pr.name, 'snapshot', pr.snapshot) order by m.joined_at)
                         from group_members m join profiles pr on pr.id = m.user_id where m.group_id = g.id), '[]'::json));
$$;
create or replace function public.create_group(gname text) returns json
language plpgsql security definer set search_path = public as $$
declare g groups;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if (select count(*) from groups where owner = auth.uid()) >= 20 then raise exception 'Zu viele Gruppen'; end if;
  insert into groups (name, owner) values (left(trim(gname), 40), auth.uid()) returning * into g;
  insert into group_members (group_id, user_id) values (g.id, auth.uid());
  return group_json(g);
end $$;
create or replace function public.join_group(gcode text) returns json
language plpgsql security definer set search_path = public as $$
declare g groups;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select * into g from groups where code = upper(trim(gcode));
  if g.id is null then raise exception 'Gruppe nicht gefunden' using errcode = 'P0002'; end if;
  if (select count(*) from group_members where group_id = g.id) >= 100 then raise exception 'Gruppe ist voll'; end if;
  insert into group_members (group_id, user_id) values (g.id, auth.uid()) on conflict do nothing;
  return group_json(g);
end $$;
create or replace function public.leave_group(gid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from group_members where group_id = gid and user_id = auth.uid();
  delete from groups where id = gid and not exists (select 1 from group_members where group_id = gid);
end $$;
create or replace function public.my_groups() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(group_json(g) order by g.created_at), '[]'::json)
  from groups g where g.id in (select group_id from group_members where user_id = auth.uid());
$$;
create or replace function public.group_feed(gid uuid, lim int default 30) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(post_json(x) order by x.created_at desc), '[]'::json) from (
    select po.* from posts po
    where in_group(gid) and po.user_id in (select user_id from group_members where group_id = gid)
      and (po.visibility = 'public' or po.user_id = auth.uid() or is_friend(po.user_id))
    order by po.created_at desc limit least(greatest(lim, 1), 50)) x;
$$;

-- Push: Abo speichern (auch ohne Konto) und abbestellen
create or replace function public.save_push(p_endpoint text, p_p256dh text, p_auth text, p_last_workout timestamptz, p_version text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into push_subs as s (endpoint, p256dh, auth, user_id, last_workout, last_level, sent_version, updated_at)
  values (p_endpoint, p_p256dh, p_auth, auth.uid(), p_last_workout, 0, p_version, now())
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth,
    user_id = coalesce(excluded.user_id, s.user_id),
    last_level = case when excluded.last_workout is distinct from s.last_workout then 0 else s.last_level end,
    last_workout = excluded.last_workout, sent_version = coalesce(s.sent_version, excluded.sent_version), updated_at = now();
end $$;
create or replace function public.delete_push(p_endpoint text) returns void
language sql security definer set search_path = public as $$ delete from push_subs where endpoint = p_endpoint; $$;

revoke all on function public.in_group(uuid), public.shares_group(uuid), public.can_see_post(text), public.post_json(posts),
  public.feed(text, timestamptz, int), public.profile_of(uuid), public.add_friend_id(uuid), public.toggle_like(text),
  public.group_json(groups), public.create_group(text), public.join_group(text), public.leave_group(uuid), public.my_groups(),
  public.group_feed(uuid, int), public.save_push(text, text, text, timestamptz, text), public.delete_push(text) from public, anon;
grant execute on function public.in_group(uuid), public.shares_group(uuid), public.can_see_post(text),
  public.feed(text, timestamptz, int), public.profile_of(uuid), public.add_friend_id(uuid), public.toggle_like(text),
  public.create_group(text), public.join_group(text), public.leave_group(uuid), public.my_groups(), public.group_feed(uuid, int),
  public.save_push(text, text, text, timestamptz, text), public.delete_push(text) to authenticated;
grant execute on function public.save_push(text, text, text, timestamptz, text), public.delete_push(text) to anon;
