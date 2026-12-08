-- MissionBrief : schéma initial
-- À exécuter une fois dans Supabase : SQL Editor > New query > coller > Run.

-- 1. Profils (un par compte) ------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  identifiant text not null unique check (identifiant ~ '^[a-z0-9._-]{3,30}$'),
  role        text not null check (role in ('CDG', 'CDS', 'CDU')),
  mode        text not null default 'jour'   check (mode in ('jour', 'nuit')),
  taille      text not null default 'normal' check (taille in ('normal', 'grand')),
  created_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profil : lecture de son profil" on public.profiles;
create policy "profil : lecture de son profil" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "profil : mise à jour de son profil" on public.profiles;
create policy "profil : mise à jour de son profil" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Un utilisateur ne peut modifier que ses préférences d'affichage (pas son rôle ni son identifiant).
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (mode, taille) on public.profiles to authenticated;

-- Création automatique du profil à l'inscription (identifiant et rôle transmis par l'appli).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, identifiant, role)
  values (
    new.id,
    lower(new.raw_user_meta_data ->> 'identifiant'),
    coalesce(new.raw_user_meta_data ->> 'role', 'CDG')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Missions ----------------------------------------------------------------
create table if not exists public.missions (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cadre       text not null default 'SMEPP',   -- SMEPP (CDG) ; OPO CDS / OPO CDU plus tard
  verbe       text,                            -- verbe de mission
  data        jsonb not null default '{}'::jsonb,  -- champs de l'ordre
  els         jsonb not null default '[]'::jsonb,  -- éléments de carte (APP-6)
  zone        jsonb,                               -- [[sud, ouest], [nord, est]]
  notes       jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists missions_owner_idx on public.missions (owner, updated_at desc);

alter table public.missions enable row level security;

drop policy if exists "missions : lecture des siennes" on public.missions;
create policy "missions : lecture des siennes" on public.missions
  for select to authenticated using ((select auth.uid()) = owner);

drop policy if exists "missions : création" on public.missions;
create policy "missions : création" on public.missions
  for insert to authenticated with check ((select auth.uid()) = owner);

drop policy if exists "missions : modification des siennes" on public.missions;
create policy "missions : modification des siennes" on public.missions
  for update to authenticated using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);

drop policy if exists "missions : suppression des siennes" on public.missions;
create policy "missions : suppression des siennes" on public.missions
  for delete to authenticated using ((select auth.uid()) = owner);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists missions_touch on public.missions;
create trigger missions_touch
  before update on public.missions
  for each row execute function public.touch_updated_at();
