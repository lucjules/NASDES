-- =====================================================================================================================
-- OVALIA en ligne · étape 6 : classements du monde PAR MODE DE CONDUITE (audit D43).
-- À appliquer par l'auteur, APRÈS ovalia-3-anti-triche.sql et ovalia-4-tous-les-tableaux.sql (et ovalia-5 si déjà passé :
-- ce fichier ne touche ni la modération ni les sessions). Rejouable : create or replace uniquement, aucune donnée touchée.
--
-- Avant : un seul tableau par catégorie+circuit, modes mélangés (aides fortes et sans aide dans le même classement).
-- Après : en plus du tableau historique « tt:<catégorie>:<circuit> » (inchangé, il continue de recevoir tous les temps),
-- trois tableaux « tt:<catégorie>:<circuit>:m0|m1|m2 » :
--   m0 = sans aide à la direction, sans aide au freinage, sans gaz automatique ;
--   m1 = aides légères ; m2 = aides fortes ou gaz automatique.
-- Le mode est DÉCLARÉ par l'appareil au départ du contre-la-montre (comme les temps eux-mêmes : déclaratif, pas une preuve).
-- Le client (js/15zzt-classements.js) envoie déjà les deux tableaux ; tant que ce SQL n'est pas appliqué, l'envoi par mode
-- est refusé (« ovalia:board »), le temps reste gardé sur l'appareil et repart à chaque ouverture du jeu, et l'écran
-- affiche « pas encore de classement par mode ». Aucune perte, aucun blocage : appliquer ce fichier suffit à les ouvrir.
-- Les médailles de la semaine restent déclaratives : leur preuve côté serveur exigerait de rejouer les courses
-- (hors de portée de ce SQL) ; le client le dit déjà à l'écran.
-- =====================================================================================================================

-- envoi d'un temps : identique à ovalia-3 (plancher, fantôme vérifié, mails aux amis battus),
-- seule la forme du tableau accepte le suffixe de mode « :m0|m1|m2 » (contre-la-montre seulement).
create or replace function public.ovalia_submit_time(p_secret text, p_board text, p_t_ms int, p_ghost text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); m text[]; rf record; old int; better boolean; g text := p_ghost; rk int; fr record;
begin
  perform public.ovalia_hit('t:' || pid, 30, 60);
  perform public.ovalia_hit('t', 1500, 60);
  m := regexp_match(coalesce(p_board, ''), '^(?:tt|wk:([0-9]{6})):([a-z0-9_]{1,24}):([a-z0-9_]{1,24})(?::m[0-2])?$');
  if m is null then raise exception 'ovalia:board'; end if;
  if p_board like 'wk:%' and p_board ~ ':m[0-2]$' then raise exception 'ovalia:board'; end if;          -- pas de mode sur le chrono de la semaine
  if m[1] is not null and not public.ovalia_week_ok(m[1]::int) then raise exception 'ovalia:week'; end if;
  select ref_ms, min_ms, vmax, len_m into rf from public.ovalia_refs where board = m[2] || ':' || m[3];
  if rf.ref_ms is null then raise exception 'ovalia:board'; end if;
  if p_t_ms is null or p_t_ms < greatest(5000, coalesce(rf.min_ms, (rf.ref_ms * 0.55)::int)) or p_t_ms > 900000 then raise exception 'ovalia:time'; end if;
  if g is not null or p_board like 'tt:%' then
    if not public.ovalia_ghost_ok(g, m[2], m[3], p_t_ms, coalesce(rf.vmax, 0), coalesce(rf.len_m, 0)) then raise exception 'ovalia:ghost'; end if;
  end if;
  if g is not null and pg_total_relation_size('public.ovalia_times') > 100 * 1024 * 1024 then g := null; end if;
  select t_ms into old from public.ovalia_times where board = p_board and player = pid;
  better := old is null or p_t_ms < old;
  if better then
    insert into public.ovalia_times (board, player, t_ms, ghost, created_at) values (p_board, pid, p_t_ms, g, now())
    on conflict (board, player) do update set t_ms = excluded.t_ms, ghost = excluded.ghost, created_at = excluded.created_at;
    update public.ovalia_times o set ghost = null
    from (select player, row_number() over (order by t_ms, created_at) as r from public.ovalia_times where board = p_board) x
    where o.board = p_board and o.player = x.player and x.r > 20 and o.ghost is not null;
    if p_board like 'tt:%' and p_board !~ ':m[0-2]$' then          -- mails « battu » : tableau historique seulement (pas 4 mails par record)
      for fr in
        select o.player from public.ovalia_times o join public.ovalia_friends f on f.ok and ((f.a = pid and f.b = o.player) or (f.b = pid and f.a = o.player))
        where o.board = p_board and o.player <> pid and o.t_ms > p_t_ms and (old is null or o.t_ms <= old) limit 20
      loop
        perform public.ovalia_mail(fr.player, pid, 'beat', jsonb_build_object('b', p_board, 't', p_t_ms));
      end loop;
    end if;
  end if;
  rk := public.ovalia_rank_of(p_board, pid);
  return jsonb_build_object('best', least(coalesce(old, p_t_ms), p_t_ms), 'improved', better, 'rank', rk,
    'total', (select count(*) from public.ovalia_times where board = p_board));
end $$;

-- lecture d'un tableau : identique à ovalia-4, sauf « open » qui ignore le suffixe de mode
-- (un tableau par mode est ouvert dès que catégorie+circuit existent dans ovalia_refs).
create or replace function public.ovalia_board(p_board text, p_limit int default 20, p_secret text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid; top jsonb; me jsonb := null;
begin
  perform public.ovalia_hit('b', 6000, 60);
  if p_board is null or char_length(p_board) > 64 then raise exception 'ovalia:board'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('r', r, 'p', player, 'n', name, 't', t_ms, 'g', has_g) order by r), '[]'::jsonb) into top from (
    select row_number() over (order by o.t_ms, o.created_at) as r, o.player, p.name, o.t_ms, o.ghost is not null as has_g
    from public.ovalia_times o join public.ovalia_players p on p.id = o.player where o.board = p_board order by o.t_ms, o.created_at limit greatest(1, least(coalesce(p_limit, 20), 50))
  ) x;
  if p_secret is not null then
    begin pid := public.ovalia_who(p_secret); exception when others then pid := null; end;
    if pid is not null then
      select jsonb_build_object('r', public.ovalia_rank_of(p_board, pid), 't', o.t_ms) into me from public.ovalia_times o where o.board = p_board and o.player = pid;
    end if;
  end if;
  return jsonb_build_object('top', top, 'me', me,
    'open', exists (select 1 from public.ovalia_refs where board = regexp_replace(regexp_replace(p_board, '^(tt|wk:[0-9]{6}):', ''), ':m[0-2]$', '')),
    'total', (select count(*) from public.ovalia_times where board = p_board));
end $$;

grant execute on function public.ovalia_submit_time(text, text, int, text), public.ovalia_board(text, int, text) to anon, authenticated;
