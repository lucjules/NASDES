-- =====================================================================================================================
-- OVALIA en ligne · étape 4 : un classement du monde pour chaque catégorie sur chaque circuit proposé au chrono.
--
-- À passer APRÈS ovalia-3-anti-triche.sql. Même règle : tout commence par « ovalia_ », rien de Trackigami n'est lu ni modifié.
--
-- Avant : 134 tableaux sur 329 manquaient (catégories et circuits ajoutés depuis). La base refusait ces temps (« ovalia:board »).
--   - les 134 tableaux sont ajoutés, avec leur plancher, leur pointe et leur longueur (node tools/harness/planchers.js) ;
--     les anciens ne sont pas touchés, ni aucun temps déjà envoyé ;
--   - ovalia_board dit si le tableau existe (« open ») : l'écran ne promet plus un classement qui n'existe pas.
-- Rejouable : on conflict do nothing / create or replace.
-- =====================================================================================================================

-- tableau, temps au tour réel (ms), plancher (ms), pointe la plus favorable (m/s), longueur (m)
insert into public.ovalia_refs (board, ref_ms, min_ms, vmax, len_m) values
  ('drift:remparts',65900,47522,81.9,3151), ('drift:lacets',64500,45977,81.9,3228), ('drift:clairvent',73200,53100,81.9,3703), ('drift:corbeau',84300,60975,81.9,4316), ('endu:corbeau',66000,47710,106.3,4316),
  ('endu:riviere',49500,35425,106.3,3573), ('endu:cretes',67400,50003,106.3,4881), ('endu:parc',55500,38774,106.3,4408), ('endu:bois',55600,39494,106.3,3827), ('endu:clairvent',58000,42527,106.3,3703),
  ('endu:vallees',88800,64762,106.3,6391), ('endu:cypres',49700,35186,106.3,3794), ('endu:pres',69400,50907,106.3,5017), ('endu:cendre',61200,45005,106.3,4337), ('fe:remparts',53200,38678,105.1,3151),
  ('fe:plateau',44800,32511,105.1,2672), ('fe:clairvent',59700,43644,105.1,3703), ('fesp:mont',64200,46346,108.3,4502), ('fesp:combe',49300,34764,108.3,3725), ('fesp:pres',67200,49370,108.3,5017),
  ('fesp:dunes',45500,32561,108.3,3171), ('fesp:urbain',41400,30399,108.3,2455), ('fesp:corniche',42900,31525,108.3,3382), ('fesp:pont',50100,36589,108.3,3852), ('fesp:cypres',47900,33884,108.3,3794),
  ('fesp:cretes',65400,48502,108.3,4881), ('fesp:plateau',42500,30485,108.3,2672), ('fesp:riviera',44600,31984,108.3,2382), ('fesp:roads',27200,19731,108.3,1976), ('fesp:parc',53500,37264,108.3,4408),
  ('fesp:riviere',48000,34247,108.3,3573), ('fesp:cendre',59400,43694,108.3,4337), ('fesp:remparts',50600,36465,108.3,3151), ('freg:combe',55600,39993,88.1,3725), ('freg:remparts',55700,40602,88.1,3151),
  ('freg:clairvent',62700,46296,88.1,3703), ('freg:lacets',53600,37924,88.1,3228), ('freg:plateau',46700,33990,88.1,2672), ('freg:pres',76600,56670,88.1,5017), ('freg:cendre',67200,49838,88.1,4337),
  ('freg:tirebouchon',40400,29349,88.1,2568), ('freg:dunes',50900,36847,88.1,3171), ('freg:cretes',74700,55563,88.1,4881), ('gp:parc',51000,34881,114.1,4408), ('gp:riviere',45900,32060,114.1,3573),
  ('gp:cretes',62900,45821,114.1,4881), ('gp:cityg',51500,37303,114.1,3685), ('gp:rivierag',54500,39028,114.1,3453), ('gp:colg',53300,38528,114.1,3807), ('gp:combe',46400,32406,114.1,3725),
  ('gp:bois',51300,35750,114.1,3827), ('gp:cendre',56800,41258,114.1,4337), ('gp:urbaing',53600,39054,114.1,3625), ('gp:desertg',52500,38130,114.1,4509), ('gp:vallees',82200,59204,114.1,6391),
  ('gp:cypres',45200,31646,114.1,3794), ('gp:pres',64400,46507,114.1,5017), ('gp:vallong',45400,32576,114.1,3654), ('gp:portg',52700,38216,114.1,3665), ('gp:viaducg',50600,36744,114.1,3980),
  ('gt:lacets',55400,39994,92.4,3228), ('gt:parc',62200,44443,92.4,4408), ('gt:dunes',51800,37946,92.4,3171), ('gt:bois',62000,45063,92.4,3827), ('gt:cretes',74200,55644,92.4,4881),
  ('gt:tirebouchon',41000,30073,92.4,2568), ('gt:combe',57700,41722,92.4,3725), ('gt:cypres',56300,41072,92.4,3794), ('gt:remparts',57000,41902,92.4,3151), ('gt:clairvent',63900,47361,92.4,3703),
  ('gt:vallees',98800,72446,92.4,6391), ('gt:corbeau',73000,53601,92.4,4316), ('gt:plateau',48000,35223,92.4,2672), ('gt:riviere',55300,40169,92.4,3573), ('gt:pres',76600,57187,92.4,5017),
  ('gt:cendre',67500,50359,92.4,4337), ('heavy:clairvent',90700,66570,53.2,3703), ('heavy:road',64900,47484,53.2,2862), ('heavy:plateau',66800,48758,53.2,2672), ('heavy:pres',116500,85755,53.2,5017),
  ('heavy:roads',45500,33297,53.2,1976), ('heavy:rovalin',56500,40914,53.2,2398), ('heavy:bois',89000,64738,53.2,3827), ('heavy:vallon',58200,42935,53.2,2529), ('heavy:pont',86200,63606,53.2,3852),
  ('heavy:parc',97400,70785,53.2,4408), ('hyper:parc',54100,37450,110.8,4408), ('hyper:bois',54300,37986,110.8,3827), ('hyper:cretes',65900,48057,110.8,4881), ('hyper:vallees',86800,62413,110.8,6391),
  ('hyper:cypres',48300,33927,110.8,3794), ('hyper:tirebouchon',36100,25634,110.8,2568), ('hyper:clairvent',56800,41032,110.8,3703), ('hyper:corbeau',64700,46147,110.8,4316), ('hyper:riviere',48400,34115,110.8,3573),
  ('hyper:pres',67700,49022,110.8,5017), ('hyper:cendre',59700,43241,110.8,4337), ('indy:dunes',47100,33917,119.3,3171), ('indy:pres',69200,50934,119.3,5017), ('indy:parc',55700,38676,119.3,4408),
  ('indy:moulins',42000,30394,119.3,3833), ('late:gare',18100,13789,74,883), ('legends:gare',20400,15191,64.5,883), ('midget:gare',17600,13089,70.9,883), ('midget:vieuxchene',23100,16220,70.9,1093),
  ('mod:vieuxchene',23000,16612,70.7,1093), ('monster:rx5',30900,22301,42.4,953), ('monster:vieuxchene',29800,21501,42.4,1093), ('retro:moulins',60000,44855,96.8,3833), ('rx:rx5',25800,18436,74.6,953),
  ('smod:gare',16200,11887,90.8,883), ('sprint:vieuxchene',21700,15035,84.1,1093), ('stock:plateau',52500,38811,96.4,2672), ('stock:moulins',52100,39417,96.4,3833), ('stock:parc',67900,49295,96.4,4408),
  ('tour:vallon',45000,34125,79.7,2529), ('tour:corniche',54900,41581,79.7,3382), ('tour:tirebouchon',45400,33852,79.7,2568), ('tour:cypres',62100,46451,79.7,3794), ('tour:clairvent',70700,53047,79.7,3703),
  ('tour:roads',34500,25827,79.7,1976), ('tour:urbain',51100,38390,79.7,2455), ('tour:plateau',52700,39326,79.7,2672), ('tour:riviere',61100,45370,79.7,3573), ('tour:port',47600,35744,79.7,2329),
  ('tour:combe',63500,47081,79.7,3725), ('tour:remparts',62800,46819,79.7,3151), ('tour:lacets',60800,44807,79.7,3228), ('tour:dunes',57300,42634,79.7,3171), ('tour:pont',63900,48570,79.7,3852),
  ('tour:road',48500,36429,79.7,2862), ('truck:vieuxchene',28100,20003,90.9,1093), ('truck:moulins',57800,44081,90.9,3833), ('truck:gare',19700,15062,90.9,883)
on conflict (board) do nothing;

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
    'open', exists (select 1 from public.ovalia_refs where board = regexp_replace(p_board, '^(tt|wk:[0-9]{6}):', '')), 'total', (select count(*) from public.ovalia_times where board = p_board));
end $$;
