-- MissionBrief V3 : échelon CDS (OPO CDS, carte de la section, extrait « Temps 1 » pour les CDG)
-- À exécuter une fois dans Supabase : SQL Editor > New query > coller > Run.

begin;

-- 1. Le CDG n'a plus de carte tactique : suppression des cartes archivées (décision du 11/12/2026)
update public.missions set els = '[]'::jsonb, zone = null where role = 'CDG';

-- 2. Le cadre d'ordre dépend du rôle de l'auteur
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
  if m.role = 'CDU' then raise exception 'CADRE_INDISPONIBLE'; end if;   -- OPO CDU : V4
  new.role := m.role; new.section := m.section; new.groupe := m.groupe; new.seat := m.seat;
  new.cadre := case m.role when 'CDS' then 'OPO_CDS' else 'SMEPP' end;
  select coalesce(max(numero), 0) + 1 into new.numero
  from public.missions where session_id = new.session_id and seat = m.seat;
  return new;
end;
$$;

-- 3. Extrait « Temps 1 » de l'OPO du CDS, lisible par les CDG de sa section :
--    parties 1 (situation) et 2 (mission – but), effet majeur, 1er temps, carte de la section.
create or replace function public.temps1_section(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', m.id, 'seat', m.seat, 'numero', m.numero, 'saved_at', m.saved_at, 'updated_at', m.updated_at,
           'els', m.els, 'zone', m.zone,
           'data', (select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb)
                    from jsonb_each(m.data) e
                    where e.key = any (array[
                      'eni_cie','eni_sec','eni_imm','eni_ult','eni_but','eni_h1','eni_h2','eni_fut','men_3d','men_nbc','men_autres',
                      'ami_sgtia','sections','renf_bl','renf_gen','renf_ac','renf_mort','renf_sante',
                      'eval_cdu','popu','popu_txt','meteo','sup_air','chim','mines','mines_type','ressort','media',
                      'but','mission','mission_txt','effet','t1']))
         ) order by m.numero desc), '[]'::jsonb)
  from public.missions m
  join public.members me on me.session_id = m.session_id and me.user_id = (select auth.uid())
  join public.sessions s on s.id = m.session_id
  where m.session_id = p_session
    and s.expires_at > now()
    and me.role = 'CDG'
    and m.role = 'CDS' and m.section = me.section
    and m.statut = 'enregistree';
$$;

revoke all on function public.temps1_section(uuid) from public, anon;
grant execute on function public.temps1_section(uuid) to authenticated;

commit;
