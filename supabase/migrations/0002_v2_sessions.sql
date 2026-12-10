-- MissionBrief V2 : sessions mission partagées par code
-- À exécuter une fois dans Supabase : SQL Editor > New query > coller > Run.
--
-- ATTENTION : ce script EFFACE tous les comptes et toutes les missions de la V1
-- (décision du 10/12/2026). Il ne doit être exécuté qu'une seule fois.

begin;

-- 0. Remise à zéro V1 ---------------------------------------------------------
drop table if exists public.missions cascade;
delete from auth.users;                          -- supprime aussi les profils (cascade)
alter table public.profiles drop column if exists role;   -- le rôle se choisit désormais par session

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, identifiant)
  values (new.id, lower(new.raw_user_meta_data ->> 'identifiant'));
  return new;
end;
$$;

-- 1. Sessions -------------------------------------------------------------------
create table public.sessions (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique check (code ~ '^[A-Z0-9]{3}-[A-Z0-9]{3}$'),
  created_by  uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '30 days'
);

-- 2. Membres : une place par utilisateur et par session -------------------------
create table public.members (
  session_id  uuid not null references public.sessions (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  role        text not null check (role in ('CDU', 'CDS', 'CDG')),
  section     smallint,
  groupe      smallint,
  seat        text generated always as (
                case role
                  when 'CDU' then 'CDU'
                  when 'CDS' then 'CDS-' || section::text
                  else 'CDG-' || groupe::text
                end) stored,
  joined_at   timestamptz not null default now(),
  primary key (session_id, user_id),
  unique (session_id, seat),
  check (
       (role = 'CDU' and section is null and groupe is null)
    or (role = 'CDS' and section in (10, 20, 30, 40) and groupe is null)
    or (role = 'CDG' and groupe in (11,12,13,14, 21,22,23,24, 31,32,33,34, 41,42,43,44)
                     and section = (groupe / 10) * 10)
  )
);

-- 3. Missions -------------------------------------------------------------------
create table public.missions (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.sessions (id) on delete cascade,
  author      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role        text not null,
  section     smallint,
  groupe      smallint,
  seat        text not null,
  numero      int  not null default 1,          -- rang de la mission pour cette place dans la session
  cadre       text not null default 'SMEPP',    -- OPO CDS / OPO CDU en V3
  statut      text not null default 'brouillon' check (statut in ('brouillon', 'enregistree')),
  verbe       text,
  data        jsonb not null default '{}'::jsonb,
  els         jsonb not null default '[]'::jsonb,
  zone        jsonb,
  notes       jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  saved_at    timestamptz
);
create index missions_session_idx on public.missions (session_id, seat, numero);

-- 4. Règles de visibilité ---------------------------------------------------------
-- Son propre ordre : toujours (brouillon compris).
-- Ordres enregistrés des autres, dans une session non expirée dont on est membre :
--   CDU : tous les ordres de la session
--   CDS : ordres des CDG de sa section + ordres des autres CDS de la compagnie
--   CDG : ordres des autres CDG de sa section
create or replace function public.mission_visible(p_session uuid, p_author uuid, p_statut text, p_role text, p_section smallint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_author = (select auth.uid())
      or (p_statut = 'enregistree' and exists (
            select 1
            from public.members me
            join public.sessions s on s.id = me.session_id
            where me.session_id = p_session
              and me.user_id = (select auth.uid())
              and s.expires_at > now()
              and (    me.role = 'CDU'
                   or (me.role = 'CDS' and (p_role = 'CDS' or (p_role = 'CDG' and p_section = me.section)))
                   or (me.role = 'CDG' and p_role = 'CDG' and p_section = me.section))));
$$;

-- Avant création : la mission prend la place de son auteur dans la session.
create or replace function public.missions_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare m public.members;
begin
  new.author := auth.uid();
  select me.* into m
  from public.members me join public.sessions s on s.id = me.session_id
  where me.session_id = new.session_id and me.user_id = new.author and s.expires_at > now();
  if not found then raise exception 'NON_MEMBRE'; end if;
  new.role := m.role; new.section := m.section; new.groupe := m.groupe; new.seat := m.seat;
  select coalesce(max(numero), 0) + 1 into new.numero
  from public.missions where session_id = new.session_id and seat = m.seat;
  return new;
end;
$$;
create trigger missions_insert before insert on public.missions
  for each row execute function public.missions_before_insert();

-- Avant modification : session, auteur et place ne changent pas.
create or replace function public.missions_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.session_id := old.session_id; new.author := old.author; new.role := old.role;
  new.section := old.section; new.groupe := old.groupe; new.seat := old.seat;
  new.numero := old.numero; new.created_at := old.created_at; new.updated_at := now();
  return new;
end;
$$;
create trigger missions_update before update on public.missions
  for each row execute function public.missions_before_update();

-- 5. Sécurité au niveau des lignes ----------------------------------------------
alter table public.sessions enable row level security;
alter table public.members  enable row level security;
alter table public.missions enable row level security;

create policy "sessions : lecture par les membres" on public.sessions
  for select to authenticated
  using (exists (select 1 from public.members me where me.session_id = sessions.id and me.user_id = (select auth.uid())));

create policy "membres : lecture de ses places" on public.members
  for select to authenticated using (user_id = (select auth.uid()));

create policy "missions : lecture selon la hiérarchie" on public.missions
  for select to authenticated
  using (public.mission_visible(session_id, author, statut, role, section));
create policy "missions : création" on public.missions
  for insert to authenticated with check (true);           -- le déclencheur vérifie l'appartenance
create policy "missions : modification des siennes" on public.missions
  for update to authenticated using (author = (select auth.uid())) with check (author = (select auth.uid()));
create policy "missions : suppression des siennes" on public.missions
  for delete to authenticated using (author = (select auth.uid()));

-- Sessions et membres ne se modifient que par les fonctions ci-dessous.
revoke all on public.sessions, public.members from anon, authenticated;
grant select on public.sessions, public.members to authenticated;
revoke all on public.missions from anon;
grant select, insert, update, delete on public.missions to authenticated;

-- 6. Fonctions appelées par l'application ---------------------------------------
create or replace function public.norm_code(p text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when length(c) = 6 then substr(c, 1, 3) || '-' || substr(c, 4, 3) else c end
  from (select upper(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9]', '', 'g')) as c) x;
$$;

-- Crée un nouveau code mission (valable 30 jours).
create or replace function public.create_session()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  b bytea; c text; i int;
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  loop
    b := uuid_send(gen_random_uuid());
    c := '';
    for i in 0..5 loop
      c := c || substr(alphabet, 1 + (get_byte(b, i) % length(alphabet)), 1);
    end loop;
    c := substr(c, 1, 3) || '-' || substr(c, 4, 3);
    begin
      insert into public.sessions (code, created_by) values (c, auth.uid());
      return c;
    exception when unique_violation then
      -- code déjà pris : on recommence
    end;
  end loop;
end;
$$;

-- Informations d'une session avant d'y entrer : places occupées, place actuelle.
create or replace function public.session_info(p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare s public.sessions; mine text;
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  select * into s from public.sessions where code = public.norm_code(p_code);
  if not found then raise exception 'CODE_INCONNU'; end if;
  if s.expires_at <= now() then raise exception 'SESSION_EXPIREE'; end if;
  select seat into mine from public.members where session_id = s.id and user_id = auth.uid();
  return jsonb_build_object(
    'code', s.code,
    'expires_at', s.expires_at,
    'my_seat', mine,
    'taken', coalesce((select jsonb_agg(seat) from public.members
                       where session_id = s.id and user_id <> auth.uid()), '[]'::jsonb));
end;
$$;

-- Entrer dans une session à une place (rôle + numéro). Rejouer l'appel change de place.
create or replace function public.join_session(p_code text, p_role text, p_section int default null, p_groupe int default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare s public.sessions; m public.members;
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  select * into s from public.sessions where code = public.norm_code(p_code);
  if not found then raise exception 'CODE_INCONNU'; end if;
  if s.expires_at <= now() then raise exception 'SESSION_EXPIREE'; end if;
  if p_role = 'CDU' then p_section := null; p_groupe := null;
  elsif p_role = 'CDS' then p_groupe := null;
  elsif p_role = 'CDG' then p_section := (p_groupe / 10) * 10;
  else raise exception 'ROLE_INVALIDE';
  end if;
  begin
    insert into public.members (session_id, user_id, role, section, groupe)
    values (s.id, auth.uid(), p_role, p_section, p_groupe)
    on conflict (session_id, user_id) do update
      set role = excluded.role, section = excluded.section, groupe = excluded.groupe, joined_at = now()
    returning * into m;
  exception
    when unique_violation then raise exception 'PLACE_OCCUPEE';
    when check_violation then raise exception 'ROLE_INVALIDE';
  end;
  return jsonb_build_object('session_id', s.id, 'code', s.code, 'expires_at', s.expires_at,
                            'role', m.role, 'section', m.section, 'groupe', m.groupe, 'seat', m.seat);
end;
$$;

revoke all on function public.create_session(), public.session_info(text),
  public.join_session(text, text, int, int), public.mission_visible(uuid, uuid, text, text, smallint) from public, anon;
grant execute on function public.create_session(), public.session_info(text),
  public.join_session(text, text, int, int), public.mission_visible(uuid, uuid, text, text, smallint) to authenticated;

commit;
