-- =====================================================================================================================
-- OVALIA en ligne · étape 7 : reports de bug et de pénalité injuste (panneau F9 du jeu).
--
-- ⚠ NON APPLIQUÉ : à appliquer par le propriétaire du projet Supabase, après les étapes 1 à 6
-- (Supabase → SQL Editor → coller tout ce fichier → Run). Rejouable : create … if not exists /
-- create or replace / drop policy if exists. Rien de Trackigami n'est touché, ovalia-5 et ovalia-6
-- ne sont pas modifiés.
--
-- Ce que ça crée :
--   - ovalia_bug_reports : un report = catégorie, gravité, description, contexte machine complet
--     (jsonb, schéma dans docs/REPORTS.md), pénalité concernée et retrait éventuel, version, graine,
--     joueur. Aucune lecture publique : on lit dans le tableau de bord (Table Editor).
--   - bucket Storage PRIVÉ « ovalia-reports » : les captures (JPEG compressé par le jeu, 600 Ko max,
--     types image seulement). Aucune lecture publique : on regarde dans Storage → ovalia-reports.
--   - ovalia_bug_report(p_secret, …) : crée la ligne (compte connecté seulement, le code personnel
--     fait foi comme partout dans le jeu) et rend un chemin d'upload unique et non devinable.
--     Plafond anti-abus : 20 reports par joueur et par jour.
--   - La policy Storage n'autorise l'upload QUE sur le chemin exact d'une ligne créée il y a moins
--     de 15 minutes et pas encore pourvue d'image (ovalia_bug_report_path_ok). Un seul upload par
--     report, aucun écrasement (x-upsert refusé côté jeu), aucune lecture, aucune suppression par
--     les joueurs. Les invités (sans compte) ne peuvent rien envoyer : leur report reste local.
--   - ovalia_bug_report_image_done(p_secret, p_id) : marque la capture arrivée, ferme le chemin.
--
-- Rétention conseillée : supprimer les reports traités (Table Editor → ovalia_bug_reports →
-- sélectionner → Delete) et la capture du même nom dans Storage → ovalia-reports. La capture peut
-- montrer un pseudo et la discussion : ne pas la republier telle quelle.
-- =====================================================================================================================

create table if not exists public.ovalia_bug_reports (
  id bigint generated always as identity primary key,
  player uuid not null references public.ovalia_players (id) on delete cascade,
  cat text not null check (cat in ('bug', 'penalty', 'other')),
  sev text not null check (sev in ('low', 'mid', 'high')),
  descr text not null check (char_length(descr) between 1 and 2000),
  ctx jsonb not null check (pg_column_size(ctx) <= 262144),
  penalty jsonb check (penalty is null or pg_column_size(penalty) <= 16384),
  penalty_removed boolean not null default false,
  game_version text not null default '' check (char_length(game_version) <= 120),
  seed text check (seed is null or char_length(seed) <= 32),
  player_no int not null default 1 check (player_no between 1 and 4),
  image_path text unique check (image_path is null or image_path ~ '^r/[0-9a-f-]{36}\.jpg$'),
  image_done boolean not null default false,
  created_at timestamptz not null default now(),
  handled_at timestamptz
);
create index if not exists ovalia_bug_reports_created on public.ovalia_bug_reports (created_at desc);
create index if not exists ovalia_bug_reports_player on public.ovalia_bug_reports (player, created_at desc);

alter table public.ovalia_bug_reports enable row level security;
revoke all on table public.ovalia_bug_reports from anon, authenticated, public;
-- aucune policy de lecture ou d'écriture directe : tout passe par les fonctions ci-dessous,
-- la lecture se fait dans le tableau de bord Supabase (rôle propriétaire).

-- bucket privé des captures : 600 Ko max, images seulement
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ovalia-reports', 'ovalia-reports', false, 614400, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do update
  set public = false, file_size_limit = 614400,
      allowed_mime_types = array['image/jpeg', 'image/webp', 'image/png'];

-- créer un report : compte obligatoire (ovalia_who lève si le code personnel est inconnu)
create or replace function public.ovalia_bug_report(
  p_secret text, p_cat text, p_sev text, p_desc text, p_ctx jsonb, p_pen jsonb,
  p_removed boolean, p_version text, p_seed text, p_player int, p_has_image boolean
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); n int; rid bigint; path text;
begin
  if p_cat not in ('bug', 'penalty', 'other') or p_sev not in ('low', 'mid', 'high')
     or p_desc is null or char_length(trim(p_desc)) < 1 or p_ctx is null
     or pg_column_size(p_ctx) > 262144 then
    raise exception 'ovalia:report';
  end if;
  select count(*) into n from public.ovalia_bug_reports
   where player = pid and created_at > now() - interval '1 day';
  if n >= 20 then raise exception 'ovalia:rate'; end if;          -- plafond anti-abus : 20 reports par jour
  path := case when p_has_image then 'r/' || gen_random_uuid()::text || '.jpg' end;
  insert into public.ovalia_bug_reports
    (player, cat, sev, descr, ctx, penalty, penalty_removed, game_version, seed, player_no, image_path)
  values
    (pid, p_cat, p_sev, left(trim(p_desc), 2000), p_ctx, p_pen, coalesce(p_removed, false),
     left(coalesce(p_version, ''), 120), left(p_seed, 32),
     least(4, greatest(1, coalesce(p_player, 1))), path)
  returning id into rid;
  return jsonb_build_object('ok', true, 'id', rid, 'path', path);
end $$;

-- ce chemin d'upload est-il encore ouvert ? (ligne récente, image pas encore arrivée)
create or replace function public.ovalia_bug_report_path_ok(p_path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.ovalia_bug_reports
     where image_path = p_path and not image_done
       and created_at > now() - interval '15 minutes'
  );
$$;

-- la capture est arrivée : on ferme le chemin
create or replace function public.ovalia_bug_report_image_done(p_secret text, p_id bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret);
begin
  update public.ovalia_bug_reports set image_done = true
   where id = p_id and player = pid and image_path is not null;
  if not found then raise exception 'ovalia:report'; end if;
  return jsonb_build_object('ok', true);
end $$;

-- Storage : upload seulement, sur le chemin exact ouvert par la ligne, rien d'autre.
-- Pas de policy SELECT/UPDATE/DELETE : aucune lecture publique, aucun écrasement, aucune suppression joueur.
drop policy if exists ovalia_reports_upload on storage.objects;
create policy ovalia_reports_upload on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'ovalia-reports'
    and public.ovalia_bug_report_path_ok(name)
  );

revoke all on function
  public.ovalia_bug_report(text, text, text, text, jsonb, jsonb, boolean, text, text, int, boolean),
  public.ovalia_bug_report_image_done(text, bigint)
  from public;
grant execute on function
  public.ovalia_bug_report(text, text, text, text, jsonb, jsonb, boolean, text, text, int, boolean),
  public.ovalia_bug_report_image_done(text, bigint),
  public.ovalia_bug_report_path_ok(text)
  to anon, authenticated;
