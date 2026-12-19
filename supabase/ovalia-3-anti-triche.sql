-- =====================================================================================================================
-- OVALIA en ligne · étape 3 : anti-triche des classements du monde.
--
-- À passer APRÈS ovalia-2-comptes.sql. Même règle : tout commence par « ovalia_ », rien de Trackigami n'est lu ni modifié.
--
-- Avant : la base refusait seulement les temps plus rapides que 55 % du temps de référence. Maintenant :
--   - chaque tableau a un PLANCHER calculé par le jeu (tools/harness/planchers.js) : 85 % du tour parfait de la ligne idéale,
--     avec la voiture dans ses meilleurs réglages, au niveau de physique le plus rapide ; plus vite, c'est impossible ;
--   - chaque temps du contre-la-montre doit venir avec son FANTÔME (le jeu l'envoie toujours), et la base le relit :
--     somme de contrôle, catégorie et circuit, temps annoncé, nombre de relevés (un toutes les 0,12 s), vitesse sur chaque
--     tranche de 1,2 s (au plus 1,1 × la pointe la plus favorable de la catégorie), pas de saut, tour bouclé, longueur du
--     tour plausible. Un fantôme truqué ou absent fait refuser le temps (« ovalia:ghost »).
--   - au chrono de la semaine, le fantôme reste facultatif (un tour qui n'est pas un record n'en a pas) ; s'il est là, il est
--     vérifié de la même façon.
-- Rejouable : add column if not exists / create or replace.
-- =====================================================================================================================

alter table public.ovalia_refs add column if not exists min_ms int, add column if not exists vmax real, add column if not exists len_m int;

-- planchers (ms), pointe la plus favorable (m/s), longueur du circuit (m) : node tools/harness/planchers.js
update public.ovalia_refs r set min_ms = v.m, vmax = v.v, len_m = v.l from (values
  ('kart:kart1',17684,43.5,825), ('kart:kart2',26102,43.5,1096), ('kart:kart3',21467,43.5,933), ('kart:kart4',20919,43.5,902), ('kart:kart5',26079,43.5,1073), ('kart:kart6',26560,43.5,1184),
  ('kart:kart7',24482,43.5,1032), ('late:short',14606,75.9,1148), ('late:fnight',13393,75.9,983), ('late:paper',15717,75.9,1106), ('late:oldcon',20015,75.9,1720), ('late:inter',25143,75.9,2297),
  ('late:bowl',12339,75.9,871), ('stock:short',14233,98.2,1148), ('stock:inter',22848,98.2,2297), ('stock:super',36675,98.2,3811), ('stock:tri',32948,98.2,3370), ('stock:roval',22665,98.2,2135),
  ('stock:road',35931,98.2,2925), ('stock:eight',30969,98.2,2474), ('stock:fnight',13102,98.2,983), ('stock:paper',15260,98.2,1106), ('stock:oldcon',19239,98.2,1720), ('stock:giant',41636,98.2,4588),
  ('stock:interc',23147,98.2,2302), ('stock:rovalin',28895,98.2,2414), ('stock:roads',25644,98.2,2038), ('stock:roadl',43725,98.2,3608), ('stock:vallon',32162,98.2,2536), ('stock:bowl',12123,98.2,871),
  ('stock:desert',36878,98.2,3142), ('stock:brique',38784,98.2,3971), ('stock:mont',57451,98.2,4510), ('stock:pont',45843,98.2,3868), ('mod:dirt',14831,72.4,1074), ('mod:dirtlong',17120,72.4,1351),
  ('mod:dirt3',10407,72.4,646), ('mod:dirt4',19900,72.4,1625), ('truck:short',15738,93.4,1148), ('truck:inter',25267,93.4,2297), ('truck:tri',36558,93.4,3370), ('truck:dirt',17882,93.4,1074),
  ('truck:eight',34478,93.4,2474), ('truck:fnight',14498,93.4,983), ('truck:paper',16994,93.4,1106), ('truck:interc',25582,93.4,2302), ('truck:dirtlong',20377,93.4,1351), ('truck:bowl',13400,93.4,871),
  ('truck:brique',42436,93.4,3971), ('truck:dirt4',23340,93.4,1625), ('retro:short',16594,96.6,1148), ('retro:inter',26965,96.6,2297), ('retro:super',42030,96.6,3811), ('retro:tri',38049,96.6,3370),
  ('retro:eight',35615,96.6,2474), ('retro:oldcon',22524,96.6,1720), ('retro:paper',17513,96.6,1106), ('retro:giant',48529,96.6,4588), ('retro:bowl',14089,96.6,871), ('retro:brique',44344,96.6,3971),
  ('sprint:dirt',13701,83.7,1074), ('sprint:dirtlong',15633,83.7,1351), ('sprint:short',13147,83.7,1148), ('sprint:fnight',12124,83.7,983), ('sprint:dirt3',9774,83.7,646), ('sprint:dirt4',18038,83.7,1625),
  ('gt:road',32699,93.4,2925), ('gt:roads',23248,93.4,2038), ('gt:roadl',39842,93.4,3608), ('gt:roval',19987,93.4,2135), ('gt:rovalin',25957,93.4,2414), ('gt:vallon',29219,93.4,2536),
  ('gt:city',23937,93.4,1838), ('gt:corniche',35470,93.4,3388), ('gt:col',36029,93.4,2811), ('gt:urbain',32788,93.4,2461), ('gt:viaduc',34506,93.4,2934), ('gt:desert',33600,93.4,3142),
  ('gt:foret',23670,93.4,1840), ('gt:port',30281,93.4,2336), ('gt:ring',66076,93.4,5198), ('gt:sarthe',65358,93.4,5989), ('gt:mont',52478,93.4,4510), ('gt:riviera',34629,93.4,2393),
  ('gt:pont',41803,93.4,3868), ('endu:road',28813,106.2,2925), ('endu:roadl',35223,106.2,3608), ('endu:vallon',25694,106.2,2536), ('endu:corniche',31655,106.2,3388), ('endu:roval',17229,106.2,2135),
  ('endu:rovalin',23146,106.2,2414), ('endu:roads',20457,106.2,2038), ('endu:desert',29896,106.2,3142), ('endu:viaduc',30772,106.2,2934), ('endu:col',32364,106.2,2811), ('endu:sarthe',58112,106.2,5989),
  ('endu:ring',58740,106.2,5198), ('endu:mont',47056,106.2,4510), ('endu:pont',36891,106.2,3868), ('indy:inter',17844,119.1,2297), ('indy:super',27984,119.1,3811), ('indy:tri',26382,119.1,3370),
  ('indy:giant',32265,119.1,4588), ('indy:interc',18041,119.1,2302), ('indy:road',29264,119.1,2925), ('indy:roads',20840,119.1,2038), ('indy:corniche',31649,119.1,3388), ('indy:desert',30018,119.1,3142),
  ('indy:urbain',30055,119.1,2461), ('indy:port',27629,119.1,2336), ('indy:bowl',9910,119.1,871), ('indy:brique',31277,119.1,3971), ('indy:riviera',31828,119.1,2393), ('gp:road',25841,113.7,2925),
  ('gp:roads',18296,113.7,2038), ('gp:roadl',31551,113.7,3608), ('gp:vallon',23040,113.7,2536), ('gp:city',19306,113.7,1838), ('gp:corniche',28576,113.7,3388), ('gp:rovalin',21106,113.7,2414),
  ('gp:urbain',27243,113.7,2461), ('gp:viaduc',27877,113.7,2934), ('gp:desert',26976,113.7,3142), ('gp:port',24791,113.7,2336), ('gp:col',29548,113.7,2811), ('gp:riviera',28804,113.7,2393),
  ('gp:ring',53362,113.7,5198), ('gp:mont',43113,113.7,4510), ('gp:pont',33262,113.7,3868), ('hyper:road',27603,111.1,2925), ('hyper:roval',16659,111.1,2135), ('hyper:roads',19634,111.1,2038),
  ('hyper:roadl',33788,111.1,3608), ('hyper:rovalin',22327,111.1,2414), ('hyper:vallon',24643,111.1,2536), ('hyper:city',20544,111.1,1838), ('hyper:corniche',30420,111.1,3388), ('hyper:col',31135,111.1,2811),
  ('hyper:viaduc',29542,111.1,2934), ('hyper:desert',28705,111.1,3142), ('hyper:foret',20410,111.1,1840), ('hyper:port',26176,111.1,2336), ('hyper:urbain',28554,111.1,2461), ('hyper:sarthe',55834,111.1,5989),
  ('hyper:ring',56600,111.1,5198), ('hyper:mont',45239,111.1,4510), ('hyper:pont',35377,111.1,3868), ('legends:short',17548,64.4,1148), ('legends:fnight',15445,64.4,983), ('legends:paper',18401,64.4,1106),
  ('legends:oldcon',26684,64.4,1720), ('legends:bowl',13999,64.4,871), ('midget:dirt',14927,70.7,1074), ('midget:dirtlong',17342,70.7,1351), ('midget:short',14421,70.7,1148), ('midget:fnight',13115,70.7,983),
  ('midget:dirt3',10402,70.7,646), ('midget:dirt4',20227,70.7,1625), ('smod:short',12805,90.5,1148), ('smod:inter',21072,90.5,2297), ('smod:oldcon',17346,90.5,1720), ('smod:fnight',11794,90.5,983),
  ('rx:rx1',16759,74.1,1088), ('rx:rx2',20953,74.1,1300), ('rx:rx3',19357,74.1,1150), ('rx:rx4',16737,74.1,988), ('drift:roads',26930,81.9,2038), ('drift:vallon',33657,81.9,2536),
  ('drift:road',37459,81.9,2925), ('drift:city',27562,81.9,1838), ('drift:corniche',40716,81.9,3388), ('drift:port',34371,81.9,2336), ('drift:glace',23017,81.9,1367), ('drift:urbain',36973,81.9,2461),
  ('drift:drift',23841,81.9,1503), ('drift:mont',59415,81.9,4510), ('fe:urbain',29775,109.2,2461), ('fe:city',21731,109.2,1838), ('fe:port',27491,109.2,2336), ('fe:corniche',32135,109.2,3388),
  ('fe:roads',21050,109.2,2038), ('fe:rovalin',23543,109.2,2414), ('fe:riviera',31466,109.2,2393), ('derby:eight',37678,60.3,2474), ('derby:lawn',9050,60.3,356), ('derby:dirt',18647,60.3,1074),
  ('derby:derbyarena',9251,60.3,421), ('derby:stadium',12082,60.3,591), ('derby:dirt3',13114,60.3,646), ('mower:lawn',11184,25.9,356), ('mower:kart1',26334,25.9,825), ('mower:kart2',35595,25.9,1096),
  ('mower:kart3',30163,25.9,933), ('monster:dirtlong',25751,43.1,1351), ('monster:dirt',20394,43.1,1074), ('monster:rx1',22315,43.1,1088), ('monster:stadium',11973,43.1,591), ('monster:rx2',26966,43.1,1300),
  ('monster:rx3',23864,43.1,1150), ('monster:rx4',20782,43.1,988), ('monster:dirt4',31147,43.1,1625), ('freg:vallon',27985,88.8,2536), ('freg:roads',22310,88.8,2038), ('freg:corniche',35249,88.8,3388),
  ('freg:pont',40695,88.8,3868), ('freg:urbain',31809,88.8,2461)
) as v(b, m, v, l) where r.board = v.b;

-- ---------------------------------------------------------------------------------------------------------------------
-- lecture d'un entier du code d'un fantôme (7 bits par octet, le 8e dit « encore un octet ») ; j : position suivante
-- ---------------------------------------------------------------------------------------------------------------------
create or replace function public.ovalia_vint(b bytea, i int, e int, out v bigint, out j int)
language plpgsql immutable set search_path = '' as $$
declare x int; m bigint := 1;
begin
  v := 0; j := i;
  loop
    if j >= e or m > 4398046511104 then v := null; return; end if;
    x := get_byte(b, j); j := j + 1;
    v := v + (x % 128) * m; m := m * 128;
    exit when x < 128;
  end loop;
end $$;

-- ---------------------------------------------------------------------------------------------------------------------
-- le fantôme (« OVG1. » + base64url, 15w-modes3.js) est-il celui d'un vrai tour de ce temps-là, sur ce circuit ?
-- ---------------------------------------------------------------------------------------------------------------------
create or replace function public.ovalia_ghost_ok(p_code text, p_cat text, p_track text, p_t_ms int, p_vmax real, p_len int)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  s text; b bytea; e int; h int := 7; i int := 0; r record; n int; k int; q int; tc bigint; ln int;
  px int := 0; pz int := 0; p int[] := array[0, 0, 0, 0, 0, 0]; cum float8[]; x0 int; z0 int; d float8; T float8 := p_t_ms / 1000.0;
begin
  if p_code is null or char_length(p_code) > 40000 or p_code !~ '^OVG1\.[A-Za-z0-9_-]+$' then return false; end if;
  s := translate(substr(p_code, 6), '-_', '+/');
  if char_length(s) % 4 = 1 then return false; end if;
  s := s || repeat('=', (4 - char_length(s) % 4) % 4);
  begin b := decode(s, 'base64'); exception when others then return false; end;
  e := length(b) - 2; if e < 8 then return false; end if;
  for k in 0 .. e - 1 loop h := (h * 31 + get_byte(b, k)) % 65521; end loop;
  if get_byte(b, e) <> h / 256 or get_byte(b, e + 1) <> h % 256 then return false; end if;
  -- version, catégorie, circuit, temps (1/100 s), nom, nombre de relevés
  r := public.ovalia_vint(b, i, e); if r.v is distinct from 1 then return false; end if; i := r.j;
  r := public.ovalia_vint(b, i, e); ln := r.v; i := r.j; if ln is null or ln > 96 or i + ln > e then return false; end if;
  if convert_from(substring(b from i + 1 for ln), 'UTF8') <> p_cat then return false; end if; i := i + ln;
  r := public.ovalia_vint(b, i, e); ln := r.v; i := r.j; if ln is null or ln > 96 or i + ln > e then return false; end if;
  if convert_from(substring(b from i + 1 for ln), 'UTF8') <> p_track then return false; end if; i := i + ln;
  r := public.ovalia_vint(b, i, e); tc := r.v; i := r.j; if tc is null or abs(tc * 10 - p_t_ms) > 20 then return false; end if;
  r := public.ovalia_vint(b, i, e); ln := r.v; i := r.j; if ln is null or ln > 96 or i + ln > e then return false; end if; i := i + ln;
  r := public.ovalia_vint(b, i, e); n := r.v; i := r.j; if n is null or n < 2 or n > 1000 then return false; end if;
  -- un relevé toutes les 0,12 s de jeu (au plus un par image, 6 valeurs au plus par relevé, 1000 relevés au plus)
  if n > floor(T / 0.12) + 3 or n < least(990, floor(T / 0.12 * 0.5)) then return false; end if;
  cum := array_fill(0::float8, array[n]);
  for k in 1 .. n loop
    for q in 1 .. 6 loop
      r := public.ovalia_vint(b, i, e); if r.v is null then return false; end if; i := r.j;
      p[q] := p[q] + (case when r.v % 2 = 1 then -((r.v + 1) / 2) else r.v / 2 end)::int;
      if abs(p[q]) > 2000000 then return false; end if;
    end loop;
    if k = 1 then x0 := p[1]; z0 := p[3]; cum[1] := 0;
    else
      d := sqrt(((p[1] - px)::float8) ^ 2 + ((p[3] - pz)::float8) ^ 2) / 20;          -- positions en 1/20 m
      if p_vmax > 0 and d > p_vmax * 0.25 + 3 then return false; end if;          -- un saut : au plus 0,17 s entre deux relevés
      cum[k] := cum[k - 1] + d;
      if p_vmax > 0 and k > 10 and cum[k] - cum[k - 10] > p_vmax * 1.1 * 1.2 + 2 then return false; end if;
    end if;
    px := p[1]; pz := p[3];
  end loop;
  if i <> e then return false; end if;
  -- tour complet (pas tronqué à 1000 relevés) : il boucle, et sa longueur va avec le circuit
  if n < 990 and p_len > 0 then
    if sqrt(((px - x0)::float8) ^ 2 + ((pz - z0)::float8) ^ 2) / 20 > greatest(40, p_vmax * 0.4) then return false; end if;
    if cum[n] < 0.75 * p_len then return false; end if;
  end if;
  return true;
end $$;

-- ---------------------------------------------------------------------------------------------------------------------
-- envoi d'un temps : plancher, fantôme vérifié
-- ---------------------------------------------------------------------------------------------------------------------
create or replace function public.ovalia_submit_time(p_secret text, p_board text, p_t_ms int, p_ghost text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); m text[]; rf record; old int; better boolean; g text := p_ghost; rk int; fr record;
begin
  perform public.ovalia_hit('t:' || pid, 30, 60);
  perform public.ovalia_hit('t', 1500, 60);
  m := regexp_match(coalesce(p_board, ''), '^(?:tt|wk:([0-9]{6})):([a-z0-9_]{1,24}):([a-z0-9_]{1,24})$');
  if m is null then raise exception 'ovalia:board'; end if;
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
    if p_board like 'tt:%' then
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

-- ---------------------------------------------------------------------------------------------------------------------
-- droits : la lecture des fantômes reste interne
-- ---------------------------------------------------------------------------------------------------------------------
revoke all on function public.ovalia_vint(bytea, int, int), public.ovalia_ghost_ok(text, text, text, int, real, int) from public, anon, authenticated;
grant execute on function public.ovalia_submit_time(text, text, int, text) to anon, authenticated;
