-- =====================================================================================================================
-- OVALIA en ligne · étape 8 : médailles de la semaine VALIDÉES (C46, volet C v7).
-- À appliquer par l'auteur, APRÈS ovalia-1-en-ligne.sql (et ovalia-3 si déjà passé : ce fichier ne touche ni les
-- temps ni la modération). Rejouable : create or replace + revoke/grant, aucune donnée touchée.
--
-- Avant : ovalia_week_submit recevait trois médailles déclarées par l'appareil, sans aucun recalcul : un client
-- trafiqué pouvait s'attribuer trois ors chaque semaine.
-- Après : ovalia_week_submit2 reçoit en plus la PREUVE de chaque médaille (le résultat qui l'a gagnée, rangé par le
-- jeu à l'arrivée) et la recalcule côté serveur :
--   - défi 0 (chrono) : catégorie/circuit connus de ovalia_refs, temps cohérent avec p_tt_ms, au-dessus du plancher
--     anti-triche (min_ms) ; la médaille annoncée ne peut pas dépasser ce que le temps vaut face au temps de
--     référence (or ≤ 1,01 × ref, argent ≤ 1,04 × ref, bronze ≤ 1,09 × ref — les mêmes coefficients que le jeu,
--     TT_K dans js/15c-rules.js ; ref_ms est le tour de référence de la catégorie sur le circuit) ;
--   - défis 1 et 2 (courses) : kind/need dans les barèmes possibles du jeu, métriques bornées et cohérentes
--     (place dans le plateau, places gagnées ≤ grille − 1, dépassements ≤ tours × plateau), médaille recalculée
--     depuis rank/gain/passes et need : l'annoncée ne peut pas la dépasser.
-- Une médaille sans preuve, ou dont la preuve ne recalcule pas, est ramenée à ce que la preuve vaut (souvent 0) :
-- jamais d'erreur bloquante pour un joueur honnête, jamais d'or gratuit pour un client trafiqué.
-- Limite honnête : le serveur ne rejoue pas la course ; une preuve entièrement inventée mais cohérente reste
-- possible, comme les temps déclarés. Ce qui disparaît, c'est la médaille sans aucun résultat derrière.
-- L'ancien ovalia_week_submit est révoqué pour anon/authenticated : le client actuel essaie submit2 d'abord et ne
-- retombe sur l'ancien que tant que ce fichier n'est pas appliqué. Après application, seul submit2 écrit.
-- =====================================================================================================================

create or replace function public.ovalia_week_submit2(p_secret text, p_week int, p_m int[], p_tt_ms int default null, p_proof jsonb default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  pid uuid := public.ovalia_who(p_secret); o record; nm smallint[]; tt int := p_tt_ms;
  q jsonb; calc int; i int; kind text; need int[]; rnk int; gain int; passes int; grid int; laps int; field int;
  rf record; cat text; trk text;
begin
  perform public.ovalia_hit('w:' || pid, 30, 60);
  if not public.ovalia_week_ok(p_week) then raise exception 'ovalia:week'; end if;
  if p_m is null or array_length(p_m, 1) <> 3 or exists (select 1 from unnest(p_m) v where v is null or v < 0 or v > 3) then raise exception 'ovalia:medals'; end if;
  if tt is not null and (tt < 5000 or tt > 900000) then tt := null; end if;
  nm := array[0, 0, 0]::smallint[];

  -- défi 0 : chrono de la semaine
  q := case when p_proof is not null and jsonb_typeof(p_proof) = 'array' and jsonb_array_length(p_proof) >= 1 then p_proof -> 0 else null end;
  if q is not null and jsonb_typeof(q) = 'object' and q ->> 'kind' = 'tt' and tt is not null
     and abs(coalesce((q ->> 'tt')::numeric, 0) * 1000 - tt) < 11 then
    cat := q ->> 'cat'; trk := q ->> 'track';
    if cat ~ '^[a-z0-9_]{1,24}$' and trk ~ '^[a-z0-9_]{1,24}$' then
      select ref_ms, min_ms into rf from public.ovalia_refs where board = cat || ':' || trk;
      if rf.ref_ms is not null and tt >= greatest(5000, coalesce(rf.min_ms, (rf.ref_ms * 0.55)::int)) then
        calc := case when tt <= rf.ref_ms * 1.01 then 3 when tt <= rf.ref_ms * 1.04 then 2 when tt <= rf.ref_ms * 1.09 then 1 else 0 end;
        nm[1] := least(p_m[1], calc)::smallint;
      else
        tt := null;          -- temps sous le plancher ou tableau inconnu : il ne départage pas non plus
      end if;
    else
      tt := null;
    end if;
  elsif tt is not null and (q is null or jsonb_typeof(q) <> 'object') then
    tt := null;              -- chrono sans preuve : pas de départage gratuit
  end if;

  -- défis 1 et 2 : courses (rank / gain / passes)
  for i in 2..3 loop
    q := case when p_proof is not null and jsonb_typeof(p_proof) = 'array' and jsonb_array_length(p_proof) >= i then p_proof -> (i - 1) else null end;
    if q is null or jsonb_typeof(q) <> 'object' then continue; end if;
    kind := q ->> 'kind';
    if kind not in ('rank', 'gain', 'passes') then continue; end if;
    if jsonb_typeof(q -> 'need') <> 'array' or jsonb_array_length(q -> 'need') <> 3 then continue; end if;
    need := array[(q -> 'need' ->> 0)::int, (q -> 'need' ->> 1)::int, (q -> 'need' ->> 2)::int];
    rnk := coalesce((q ->> 'rank')::int, 0); gain := coalesce((q ->> 'gain')::int, 0); passes := coalesce((q ->> 'passes')::int, 0);
    grid := coalesce((q ->> 'grid')::int, 0); laps := coalesce((q ->> 'laps')::int, 0); field := coalesce((q ->> 'field')::int, 0);
    cat := q ->> 'cat'; trk := q ->> 'track';
    if cat !~ '^[a-z0-9_]{1,24}$' or trk !~ '^[a-z0-9_]{1,24}$' then continue; end if;
    if not exists (select 1 from public.ovalia_refs where board = cat || ':' || trk) then continue; end if;
    -- barèmes possibles du jeu (Modes.fair ajuste selon la taille du plateau : bornes, pas valeurs exactes)
    if kind = 'rank' and not (need[3] = 1 and need[2] between 2 and 3 and need[1] between need[2] and 8) then continue; end if;
    if kind = 'gain' and not (need[1] between 1 and 4 and need[2] between need[1] and 8 and need[3] between need[2] and 12) then continue; end if;
    if kind = 'passes' and not (need[1] between 1 and 5 and need[2] between need[1] and 10 and need[3] between need[2] and 15) then continue; end if;
    -- métriques bornées et cohérentes
    if field < 2 or field > 40 or laps < 1 or laps > 30 or grid < 1 or grid > field then continue; end if;
    if rnk < 1 or rnk > field then continue; end if;                       -- abandon (rank 0) : aucune médaille
    if gain > grid - 1 or gain < -(field - 1) then continue; end if;
    if passes < 0 or passes > laps * field then continue; end if;
    calc := case kind
      when 'rank' then case when rnk <= need[3] then 3 when rnk <= need[2] then 2 when rnk <= need[1] then 1 else 0 end
      when 'gain' then case when gain >= need[3] then 3 when gain >= need[2] then 2 when gain >= need[1] then 1 else 0 end
      else case when passes >= need[3] then 3 when passes >= need[2] then 2 when passes >= need[1] then 1 else 0 end
    end;
    nm[i] := least(p_m[i], calc)::smallint;
  end loop;

  select * into o from public.ovalia_weeks where week = p_week and player = pid;
  if o.player is not null then
    nm := array[greatest(o.m[1], nm[1]), greatest(o.m[2], nm[2]), greatest(o.m[3], nm[3])]::smallint[];
    tt := case when o.tt_ms is null then tt when tt is null then o.tt_ms else least(o.tt_ms, tt) end;
  end if;
  insert into public.ovalia_weeks (week, player, m, score, tt_ms, updated_at) values (p_week, pid, nm, nm[1] + nm[2] + nm[3], tt, now())
  on conflict (week, player) do update set m = excluded.m, score = excluded.score, tt_ms = excluded.tt_ms,
    updated_at = case when excluded.score <> public.ovalia_weeks.score or excluded.tt_ms is distinct from public.ovalia_weeks.tt_ms then now() else public.ovalia_weeks.updated_at end;
  return public.ovalia_week_board(p_week, 0, p_secret);
end $$;

-- droits : submit2 pour les joueurs, l'ancien envoi déclaratif fermé
revoke all on function public.ovalia_week_submit2(text, int, int[], int, jsonb) from public, anon, authenticated;
grant execute on function public.ovalia_week_submit2(text, int, int[], int, jsonb) to anon, authenticated;
revoke execute on function public.ovalia_week_submit(text, int, int[], int) from anon, authenticated;
