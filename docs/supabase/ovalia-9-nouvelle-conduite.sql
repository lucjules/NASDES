-- OVALIA · 9 · nouvelle conduite (grande refonte 1.1, janvier 2027, docs/CONDUITE.md)
-- Les voitures roulent à leur vraie vitesse : les temps d'avant, plus rapides, seraient imbattables.
-- 1. les anciens temps sont COPIÉS dans ovalia_times_avant_2027, puis les classements repartent de zéro ;
-- 2. temps de référence, temps le plus court possible, pointe et longueur sont remesurés (tools/harness/planchers.js).
-- Peut être relancé sans risque : la copie et la remise à zéro ne se font qu'une fois.
-- Revenir en arrière : insert into public.ovalia_times select * from public.ovalia_times_avant_2027 on conflict do nothing;
begin;
do $$ begin
  if to_regclass('public.ovalia_times_avant_2027') is null then
    create table public.ovalia_times_avant_2027 as table public.ovalia_times;
    alter table public.ovalia_times_avant_2027 enable row level security;
    revoke all on public.ovalia_times_avant_2027 from anon, authenticated;
    delete from public.ovalia_times where board like 'tt:%' or board like 'wk:%';
  end if;
end $$;
-- tableau, temps au tour réel (ms), plancher (ms), pointe la plus favorable (m/s), longueur (m)
insert into public.ovalia_refs (board, ref_ms, min_ms, vmax, len_m) values
  ('kart:kart1',25900,18676,43.6,821), ('kart:kart4',31800,22828,43.6,896), ('kart:kart7',38000,26899,43.6,1026), ('late:paper',25800,19891,72.3,1106), ('late:bowl',17300,15900,72.3,871), ('stock:inter',31500,26804,96.4,2297),
  ('stock:roval',35700,27085,96.4,2125), ('stock:fnight',19400,16296,96.4,983), ('stock:giant',55700,42830,96.4,4588), ('stock:roads',36900,27705,96.4,1976), ('stock:bowl',16300,15142,96.4,871), ('stock:mont',84600,63327,96.4,4502),
  ('stock:plateau',58700,43771,96.4,2672), ('mod:dirtlong',28100,22822,66,1351), ('mod:vieuxchene',27400,20676,66,1093), ('truck:tri',49200,38562,90.9,3370), ('truck:fnight',20600,17398,90.9,983), ('truck:dirtlong',30600,24174,90.9,1351),
  ('truck:dirt4',33100,27186,90.9,1625), ('truck:vieuxchene',29600,22269,90.9,1093), ('retro:super',54800,42745,96.8,3811), ('retro:oldcon',31800,26351,96.8,1720), ('retro:bowl',19000,17585,96.8,871), ('sprint:dirt',22300,17735,84.1,1074),
  ('sprint:fnight',18800,15745,84.1,983), ('sprint:vieuxchene',24800,18355,84.1,1093), ('gt:roadl',60800,46189,92.4,3543), ('gt:vallon',47300,35642,92.4,2529), ('gt:col',58300,44271,92.4,2801), ('gt:desert',52000,39968,92.4,3136),
  ('gt:ring',109200,81365,92.4,5184), ('gt:riviera',57600,42598,92.4,2382), ('gt:lacets',64000,47401,92.4,3228), ('gt:parc',69100,51014,92.4,4408), ('gt:dunes',58500,44057,92.4,3171), ('gt:bois',70800,52994,92.4,3827),
  ('gt:cretes',81700,62531,92.4,4881), ('endu:road',44100,33219,106.3,2862), ('endu:corniche',48700,37259,106.3,3382), ('endu:roads',31700,23715,106.3,1976), ('endu:col',53000,40021,106.3,2801), ('endu:mont',73800,54624,106.3,4502),
  ('endu:corbeau',75200,55966,106.3,4316), ('endu:riviere',56000,41311,106.3,3573), ('endu:cretes',73500,56045,106.3,4881), ('indy:inter',24100,20524,119.3,2297), ('indy:giant',45500,32355,119.3,4588), ('indy:roads',30900,23102,119.3,1976),
  ('indy:urbain',47600,35762,119.3,2455), ('indy:brique',39600,31790,119.3,3971), ('indy:dunes',51500,38345,119.3,3171), ('gp:roadl',49800,37300,113.1,3543), ('gp:mont',68500,49989,113.1,4502), ('gp:parc',56100,40199,113.1,4408),
  ('gp:riviere',51200,37471,113.1,3573), ('gp:cretes',68300,51754,113.1,4881), ('gp:cityg',57700,43580,113.1,3685), ('gp:rivierag',62300,45553,113.1,3453), ('gp:colg',60000,45083,113.1,3807), ('hyper:roads',30900,22892,110.8,1976),
  ('hyper:vallon',41300,30767,110.8,2529), ('hyper:col',52000,38783,110.8,2801), ('hyper:foret',34800,25635,110.8,1833), ('hyper:sarthe',89100,65218,110.8,5983), ('hyper:pont',56400,42384,110.8,3852), ('hyper:parc',59500,42610,110.8,4408),
  ('hyper:bois',62300,45375,110.8,3827), ('hyper:cretes',71700,53832,110.8,4881), ('legends:short',25200,20339,64.5,1148), ('legends:oldcon',33000,27232,64.5,1720), ('midget:dirt',24400,19619,61.4,1074), ('midget:fnight',20800,17321,61.4,983),
  ('midget:gare',19600,16269,61.4,883), ('smod:inter',31100,25592,87.2,2297), ('smod:gare',17000,14283,87.2,883), ('rx:rx3',33500,24164,71.3,1143), ('drift:drift',41600,29885,80.5,1496), ('drift:road',56700,42221,80.5,2862),
  ('drift:port',55600,41471,80.5,2329), ('drift:mont',92500,68142,80.5,4502), ('drift:remparts',74700,55004,80.5,3151), ('fe:city',37800,28193,105.1,1831), ('fe:roads',33000,24270,105.1,1976), ('fe:remparts',61100,45353,105.1,3151),
  ('derby:derbyarena',21700,15203,44.4,421), ('derby:dirt',49900,28137,44.4,1074), ('mower:lawn',20100,14658,25.6,351), ('mower:kart3',50300,36606,25.6,926), ('monster:dirt',35700,27857,34.8,1074), ('monster:rx3',45400,33184,34.8,1143),
  ('monster:rx5',41500,29949,34.8,953), ('freg:roads',36000,27227,81.4,1976), ('freg:urbain',53700,40722,81.4,2455), ('freg:combe',66700,49671,81.4,3725), ('freg:remparts',66200,49780,81.4,3151), ('freg:clairvent',73900,56097,81.4,3703),
  ('tour:vallon',53100,40250,78.4,2529), ('tour:corniche',61900,47833,78.4,3382), ('tour:tirebouchon',52100,39699,78.4,2568), ('tour:cypres',72000,54876,78.4,3794), ('tour:clairvent',81600,62223,78.4,3703), ('heavy:clairvent',101900,77138,51.3,3703),
  ('heavy:road',71900,54188,51.3,2862), ('heavy:plateau',76700,57197,51.3,2672), ('heavy:pres',126600,96106,51.3,5017), ('fesp:mont',72800,53859,107.6,4502), ('fesp:combe',58200,42512,107.6,3725), ('fesp:pres',75000,57199,107.6,5017),
  ('fesp:dunes',52000,38853,107.6,3171), ('fesp:urbain',47900,36034,107.6,2455), ('kart:kart2',39500,28705,43.6,1085), ('kart:kart5',41400,29295,43.6,1062), ('late:short',22700,18686,72.3,1148), ('late:oldcon',29000,24867,72.3,1720),
  ('late:gare',19400,16259,72.3,883), ('stock:super',48100,37545,96.4,3811), ('stock:road',51700,39227,96.4,2862), ('stock:paper',24800,18733,96.4,1106), ('stock:interc',32300,27403,96.4,2302), ('stock:roadl',64100,48253,96.4,3543),
  ('stock:desert',53900,41267,96.4,3136), ('stock:pont',66900,51012,96.4,3852), ('stock:moulins',50600,41811,96.4,3833), ('mod:dirt3',17700,14738,66,646), ('truck:short',23100,18777,90.9,1148), ('truck:dirt',27200,21595,90.9,1074),
  ('truck:paper',26300,20027,90.9,1106), ('truck:bowl',17400,16160,90.9,871), ('truck:moulins',53900,44553,90.9,3833), ('retro:short',26000,20357,96.8,1148), ('retro:tri',52700,40605,96.8,3370), ('retro:paper',28900,21543,96.8,1106),
  ('retro:brique',57000,46326,96.8,3971), ('sprint:dirtlong',25000,19929,84.1,1351), ('sprint:dirt3',16000,13320,84.1,646), ('gt:road',49300,37511,92.4,2862), ('gt:roval',33500,25384,92.4,2125), ('gt:city',40200,30404,92.4,1831),
  ('gt:urbain',53000,40153,92.4,2455), ('gt:foret',39200,29304,92.4,1833), ('gt:sarthe',101000,76292,92.4,5983), ('gt:pont',64700,49393,92.4,3852), ('gt:tirebouchon',46400,35077,92.4,2568), ('gt:combe',66800,49505,92.4,3725),
  ('gt:cypres',64100,48503,92.4,3794), ('gt:remparts',65400,49163,92.4,3151), ('gt:clairvent',72200,54955,92.4,3703), ('endu:roadl',54200,40908,106.3,3543), ('endu:roval',29000,21559,106.3,2125), ('endu:desert',46600,35633,106.3,3136),
  ('endu:sarthe',91100,67846,106.3,5983), ('endu:pont',57900,44055,106.3,3852), ('endu:parc',61200,44463,106.3,4408), ('endu:bois',63600,46960,106.3,3827), ('endu:clairvent',65700,49567,106.3,3703), ('indy:super',38200,28419,119.3,3811),
  ('indy:interc',25500,20764,119.3,2302), ('indy:corniche',47000,35913,119.3,3382), ('indy:port',44100,33405,119.3,2329), ('indy:riviera',52000,38146,119.3,2382), ('indy:pres',73300,56003,119.3,5017), ('gp:corniche',45200,33998,113.1,3382),
  ('gp:pont',53500,40143,113.1,3852), ('gp:combe',53600,38908,113.1,3725), ('gp:bois',58300,42538,113.1,3827), ('gp:cendre',62800,46999,113.1,4337), ('gp:urbaing',59700,45135,113.1,3625), ('gp:desertg',57500,43715,113.1,4509),
  ('hyper:road',43000,31966,110.8,2862), ('hyper:roadl',52800,39366,110.8,3543), ('hyper:city',36000,26729,110.8,1831), ('hyper:viaduc',46700,35178,110.8,2908), ('hyper:port',44300,32996,110.8,2329), ('hyper:ring',97200,71089,110.8,5184),
  ('hyper:vallees',96100,71015,110.8,6391), ('hyper:cypres',55400,40838,110.8,3794), ('hyper:tirebouchon',40800,30159,110.8,2568), ('hyper:clairvent',64500,47995,110.8,3703), ('legends:fnight',22500,18696,64.5,983), ('legends:bowl',19300,17246,64.5,871),
  ('midget:dirtlong',28000,22645,61.4,1351), ('midget:dirt3',17200,14214,61.4,646), ('midget:vieuxchene',27000,20274,61.4,1093), ('smod:oldcon',25100,21543,87.2,1720), ('rx:rx1',28100,20766,71.3,1084), ('rx:rx4',28500,20750,71.3,983),
  ('drift:roads',40800,29876,80.5,1976), ('drift:city',45900,33933,80.5,1831), ('drift:glace',39400,28200,80.5,1362), ('drift:lacets',74600,53722,80.5,3228), ('drift:clairvent',82000,61033,80.5,3703), ('fe:port',46200,34579,105.1,2329),
  ('fe:rovalin',41700,31160,105.1,2398), ('fe:plateau',52100,38513,105.1,2672), ('derby:eight',115200,55940,44.4,2463), ('derby:stadium',29000,18875,44.4,586), ('mower:kart1',40700,30145,25.6,821), ('monster:stadium',23600,17441,34.8,586),
  ('monster:rx1',41100,30864,34.8,1084), ('monster:rx4',39200,28768,34.8,983), ('monster:vieuxchene',37900,28659,34.8,1093), ('freg:corniche',56800,43659,81.4,3382), ('freg:lacets',64100,47641,81.4,3228), ('freg:plateau',55800,41923,81.4,2672),
  ('freg:pres',88100,67641,81.4,5017), ('freg:cendre',77600,59436,81.4,4337), ('tour:roads',39800,30130,78.4,1976), ('tour:urbain',59600,45306,78.4,2455), ('tour:plateau',62100,46605,78.4,2672), ('tour:riviere',70400,53172,78.4,3573),
  ('tour:port',55500,42304,78.4,2329), ('heavy:roads',50800,38339,51.3,1976), ('heavy:rovalin',62500,46735,51.3,2398), ('heavy:bois',100200,75134,51.3,3827), ('fesp:corniche',48100,36698,107.6,3382), ('fesp:pont',57100,43389,107.6,3852),
  ('fesp:cypres',55800,41580,107.6,3794), ('fesp:cretes',72400,55340,107.6,4881), ('fesp:plateau',49500,36784,107.6,2672), ('fesp:riviera',52200,38259,107.6,2382), ('kart:kart3',33000,23385,43.6,926), ('kart:kart6',37700,27189,43.6,1178),
  ('late:fnight',20300,17202,72.3,983), ('late:inter',36800,29788,72.3,2297), ('stock:short',21700,17587,96.4,1148), ('stock:tri',46200,36129,96.4,3370), ('stock:eight',47800,36248,96.4,2463), ('stock:oldcon',26400,22896,96.4,1720),
  ('stock:rovalin',47100,35657,96.4,2398), ('stock:vallon',50000,37318,96.4,2529), ('stock:brique',49600,41374,96.4,3971), ('stock:parc',72100,53423,96.4,4408), ('mod:dirt',24800,20017,66,1074), ('mod:dirt4',31100,26151,66,1625),
  ('truck:inter',33700,28640,90.9,2297), ('truck:eight',50900,38794,90.9,2463), ('truck:interc',34500,29284,90.9,2302), ('truck:brique',52800,44083,90.9,3971), ('truck:gare',19800,16517,90.9,883), ('retro:inter',38100,30818,96.8,2297),
  ('retro:eight',55000,41321,96.8,2463), ('retro:giant',62000,48481,96.8,4588), ('retro:moulins',58200,46713,96.8,3833), ('sprint:short',21100,16999,84.1,1148), ('sprint:dirt4',27100,22619,84.1,1625), ('gt:roads',35200,26543,92.4,1976),
  ('gt:rovalin',44500,33585,92.4,2398), ('gt:corniche',54500,41892,92.4,3382), ('gt:viaduc',52700,40421,92.4,2908), ('gt:port',49200,37527,92.4,2329), ('gt:mont',81300,61124,92.4,4502), ('gt:vallees',109200,82950,92.4,6391),
  ('gt:corbeau',83400,62615,92.4,4316), ('gt:plateau',55600,41536,92.4,2672), ('gt:riviere',62800,46888,92.4,3573), ('gt:pres',84300,64846,92.4,5017), ('gt:cendre',74600,57284,92.4,4337), ('endu:vallon',42300,31832,106.3,2529),
  ('endu:rovalin',39500,29371,106.3,2398), ('endu:viaduc',47700,36461,106.3,2908), ('endu:ring',98800,73194,106.3,5184), ('endu:vallees',98300,73753,106.3,6391), ('endu:cypres',56800,42425,106.3,3794), ('endu:pres',76100,58016,106.3,5017),
  ('endu:cendre',67500,51371,106.3,4337), ('indy:tri',36500,27889,119.3,3370), ('indy:road',43000,32432,119.3,2862), ('indy:desert',45100,34517,119.3,3136), ('indy:bowl',13400,12615,119.3,871), ('indy:parc',59200,42764,119.3,4408),
  ('indy:moulins',39400,32791,119.3,3833), ('gp:ring',91300,66900,113.1,5184), ('gp:vallees',91000,67431,113.1,6391), ('gp:cypres',51600,37809,113.1,3794), ('gp:pres',70800,53217,113.1,5017), ('gp:vallong',51100,38513,113.1,3654),
  ('gp:portg',58800,44399,113.1,3665), ('gp:viaducg',56100,42497,113.1,3980), ('hyper:roval',28100,20614,110.8,2125), ('hyper:rovalin',38700,28374,110.8,2398), ('hyper:corniche',47500,35860,110.8,3382), ('hyper:desert',45500,34259,110.8,3136),
  ('hyper:urbain',47700,35306,110.8,2455), ('hyper:mont',72300,52693,110.8,4502), ('hyper:corbeau',73900,54215,110.8,4316), ('hyper:riviere',54600,39761,110.8,3573), ('hyper:pres',74300,55764,110.8,5017), ('hyper:cendre',66000,49374,110.8,4337),
  ('legends:paper',28500,21734,64.5,1106), ('legends:gare',21500,17661,64.5,883), ('midget:short',23300,19013,61.4,1148), ('midget:dirt4',31900,26213,61.4,1625), ('smod:short',20000,16317,87.2,1148), ('smod:fnight',17700,15071,87.2,983),
  ('rx:rx2',35700,26272,71.3,1293), ('rx:rx5',30800,22302,71.3,953), ('drift:vallon',54600,40002,80.5,2529), ('drift:corniche',63200,47105,80.5,3382), ('drift:urbain',59700,44321,80.5,2455), ('drift:corbeau',95800,70385,80.5,4316),
  ('fe:urbain',49900,36995,105.1,2455), ('fe:corniche',50500,37954,105.1,3382), ('fe:riviera',54200,39467,105.1,2382), ('fe:clairvent',67500,50404,105.1,3703), ('derby:lawn',19700,13692,44.4,351), ('derby:dirt3',29600,20318,44.4,646),
  ('mower:kart2',60800,45263,25.6,1085), ('monster:dirtlong',44300,33748,34.8,1351), ('monster:rx2',51100,37786,34.8,1293), ('monster:dirt4',53100,39665,34.8,1625), ('freg:vallon',47600,36126,81.4,2529), ('freg:pont',66800,51059,81.4,3852),
  ('freg:tirebouchon',47400,35785,81.4,2568), ('freg:dunes',59700,45064,81.4,3171), ('freg:cretes',85100,65704,81.4,4881), ('tour:combe',74600,55857,78.4,3725), ('tour:remparts',73300,55340,78.4,3151), ('tour:lacets',71400,53350,78.4,3228),
  ('tour:dunes',66100,49839,78.4,3171), ('tour:pont',73400,56267,78.4,3852), ('tour:road',55700,42575,78.4,2862), ('heavy:vallon',66600,50108,51.3,2529), ('heavy:pont',95400,72380,51.3,3852), ('heavy:parc',104700,77253,51.3,4408),
  ('fesp:roads',31200,23401,107.6,1976), ('fesp:parc',60200,43585,107.6,4408), ('fesp:riviere',55000,40547,107.6,3573), ('fesp:cendre',66600,50649,107.6,4337), ('fesp:remparts',58600,43619,107.6,3151)
on conflict (board) do update set ref_ms = excluded.ref_ms, min_ms = excluded.min_ms, vmax = excluded.vmax, len_m = excluded.len_m;
commit;
