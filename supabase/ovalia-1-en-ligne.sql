-- =====================================================================================================================
-- OVALIA en ligne · étape 1 : pilotes, classements (contre-la-montre, défis de la semaine), fantômes, sauvegarde en ligne.
--
-- Même projet Supabase que Trackigami, mais RIEN de commun : toutes les tables et fonctions commencent par « ovalia_ »,
-- aucune table ni fonction existante n'est lue ni modifiée.
--
-- Sécurité :
--   - aucune table n'est lisible ni modifiable directement (RLS activée, aucune politique, droits retirés à anon et authenticated) ;
--   - tout passe par les fonctions ci-dessous (security definer, search_path vide, noms complets) ;
--   - un pilote est identifié par un CODE SECRET (26 lettres et chiffres, 130 bits) tiré au hasard par le jeu ; la base n'en garde
--     que l'empreinte SHA-256. Le code sert aussi à retrouver son pilote et sa sauvegarde sur un autre appareil ;
--   - plafonds de cadence en base (par pilote et pour tous), plafonds de taille (fantômes, sauvegardes, place occupée par les tables) ;
--   - un temps plus rapide que 55 % du temps de référence du circuit (celui du jeu) est refusé ; les temps restent ANNONCÉS par le jeu.
-- Les messages d'erreur sont des codes « ovalia:… » que le jeu traduit.
-- Rejouable : create … if not exists / create or replace.
-- =====================================================================================================================

create table if not exists public.ovalia_players (
  id uuid primary key default gen_random_uuid(),
  secret_hash bytea not null unique,
  name text not null constraint ovalia_players_name_ck check (char_length(name) between 2 and 20),
  created_at timestamptz not null default now(),
  seen_at timestamptz not null default now()
);
create unique index if not exists ovalia_players_name_uq on public.ovalia_players (lower(name));

-- temps de référence d'un tour (ms) pour « catégorie:circuit » : les tableaux possibles, et le plancher des temps acceptés
create table if not exists public.ovalia_refs (
  board text primary key,
  ref_ms int not null check (ref_ms between 5000 and 900000)
);

create table if not exists public.ovalia_times (
  board text not null,                                   -- 'tt:<catégorie>:<circuit>' ou 'wk:<semaine>:<catégorie>:<circuit>'
  player uuid not null references public.ovalia_players (id) on delete cascade,
  t_ms int not null check (t_ms between 5000 and 900000),
  ghost text check (ghost is null or char_length(ghost) <= 40000),
  created_at timestamptz not null default now(),
  primary key (board, player)
);
create index if not exists ovalia_times_rank on public.ovalia_times (board, t_ms, created_at);
create index if not exists ovalia_times_player on public.ovalia_times (player);

create table if not exists public.ovalia_weeks (
  week int not null,
  player uuid not null references public.ovalia_players (id) on delete cascade,
  m smallint[] not null,                                 -- médailles des trois défis (0 à 3)
  score smallint not null,
  tt_ms int,                                             -- chrono de la semaine : départage
  updated_at timestamptz not null default now(),
  primary key (week, player)
);
create index if not exists ovalia_weeks_rank on public.ovalia_weeks (week, score desc, tt_ms, updated_at);
create index if not exists ovalia_weeks_player on public.ovalia_weeks (player);

create table if not exists public.ovalia_saves (
  player uuid primary key references public.ovalia_players (id) on delete cascade,
  data text not null check (char_length(data) <= 1500000),
  rev int not null default 1,
  label text check (label is null or char_length(label) <= 120),
  updated_at timestamptz not null default now()
);

create table if not exists public.ovalia_rate (
  k text not null,
  bucket bigint not null,
  n int not null default 0,
  exp timestamptz not null,
  primary key (k, bucket)
);
create index if not exists ovalia_rate_exp on public.ovalia_rate (exp);

alter table public.ovalia_players enable row level security;
alter table public.ovalia_refs enable row level security;
alter table public.ovalia_times enable row level security;
alter table public.ovalia_weeks enable row level security;
alter table public.ovalia_saves enable row level security;
alter table public.ovalia_rate enable row level security;
revoke all on table public.ovalia_players, public.ovalia_refs, public.ovalia_times, public.ovalia_weeks, public.ovalia_saves, public.ovalia_rate from anon, authenticated, public;

-- ---------------------------------------------------------------------------------------------------------------------
-- outils internes (non appelables depuis le jeu)
-- ---------------------------------------------------------------------------------------------------------------------

-- cadence : au plus p_max appels par tranche de p_window secondes pour la clé p_key
create or replace function public.ovalia_hit(p_key text, p_max int, p_window int) returns void
language plpgsql security definer set search_path = '' as $$
declare b bigint := floor(extract(epoch from now()) / p_window); c int;
begin
  insert into public.ovalia_rate (k, bucket, n, exp) values (p_key, b, 1, to_timestamp((b + 1) * p_window))
  on conflict (k, bucket) do update set n = public.ovalia_rate.n + 1 returning n into c;
  if c > p_max then raise exception 'ovalia:rate'; end if;
  if random() < 0.02 then delete from public.ovalia_rate where exp < now() - interval '1 hour'; end if;
end $$;

create or replace function public.ovalia_hash(p_secret text) returns bytea
language plpgsql immutable security definer set search_path = '' as $$
begin
  if p_secret is null or p_secret !~ '^[A-Z2-7]{26}$' then raise exception 'ovalia:secret'; end if;
  return extensions.digest(p_secret, 'sha256');
end $$;

-- le pilote d'un code secret (erreur s'il n'existe pas)
create or replace function public.ovalia_who(p_secret text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare pid uuid; seen timestamptz;
begin
  select id, seen_at into pid, seen from public.ovalia_players where secret_hash = public.ovalia_hash(p_secret);
  if pid is null then raise exception 'ovalia:unknown'; end if;
  if seen < now() - interval '1 hour' then update public.ovalia_players set seen_at = now() where id = pid; end if;
  return pid;
end $$;

create or replace function public.ovalia_name_ok(p_name text) returns text
language plpgsql immutable security definer set search_path = '' as $$
declare n text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
begin
  if n !~ '^[0-9A-Za-zÀ-ÖØ-öø-ÿ][0-9A-Za-zÀ-ÖØ-öø-ÿ ._''-]{1,19}$' then raise exception 'ovalia:name'; end if;
  return n;
end $$;

-- semaine ISO courante (comme le jeu : année * 100 + numéro de semaine)
create or replace function public.ovalia_week_now() returns int
language sql stable security definer set search_path = '' as $$
  select to_char(now() at time zone 'utc', 'IYYYIW')::int
$$;

create or replace function public.ovalia_week_ok(p_week int) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare cur int := public.ovalia_week_now(); prev int := to_char((now() at time zone 'utc') - interval '7 days', 'IYYYIW')::int;
  nxt int := to_char((now() at time zone 'utc') + interval '7 days', 'IYYYIW')::int;
begin
  return p_week in (cur, prev, nxt);          -- le jeu calcule la semaine à l'heure locale : une marge d'une semaine de part et d'autre
end $$;

-- ---------------------------------------------------------------------------------------------------------------------
-- pilotes
-- ---------------------------------------------------------------------------------------------------------------------

-- crée le pilote (ou le renomme s'il existe déjà) ; rend { id, name }
create or replace function public.ovalia_register(p_secret text, p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare h bytea := public.ovalia_hash(p_secret); n text := public.ovalia_name_ok(p_name); pid uuid;
begin
  select id into pid from public.ovalia_players where secret_hash = h;
  if pid is null then
    perform public.ovalia_hit('reg', 300, 3600);
    begin
      insert into public.ovalia_players (secret_hash, name) values (h, n) returning id into pid;
    exception when unique_violation then raise exception 'ovalia:name-taken';
    end;
  else
    perform public.ovalia_hit('ren:' || pid, 20, 3600);
    begin
      update public.ovalia_players set name = n, seen_at = now() where id = pid;
    exception when unique_violation then raise exception 'ovalia:name-taken';
    end;
  end if;
  return jsonb_build_object('id', pid, 'name', n);
end $$;

-- le pilote d'un code (retrouver son pilote sur un autre appareil) ; rend { id, name, save } (save : la sauvegarde en ligne existe)
create or replace function public.ovalia_me(p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid; r record;
begin
  perform public.ovalia_hit('me', 3000, 3600);
  pid := public.ovalia_who(p_secret);
  select p.id, p.name, s.rev, s.updated_at, s.label into r from public.ovalia_players p left join public.ovalia_saves s on s.player = p.id where p.id = pid;
  return jsonb_build_object('id', r.id, 'name', r.name, 'save', case when r.rev is null then null else jsonb_build_object('rev', r.rev, 'at', r.updated_at, 'label', r.label) end);
end $$;

-- efface le pilote et tout ce qu'il a envoyé (temps, fantômes, semaines, sauvegarde)
create or replace function public.ovalia_forget(p_secret text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret);
begin
  delete from public.ovalia_players where id = pid;
  return true;
end $$;

-- ---------------------------------------------------------------------------------------------------------------------
-- classements des temps (contre-la-montre et chrono de la semaine), fantômes
-- ---------------------------------------------------------------------------------------------------------------------

-- rang (1 = meilleur) d'un pilote dans un tableau, ou null
create or replace function public.ovalia_rank_of(p_board text, p_player uuid) returns int
language sql stable security definer set search_path = '' as $$
  select 1 + (select count(*) from public.ovalia_times o where o.board = p_board and (o.t_ms < m.t_ms or (o.t_ms = m.t_ms and o.created_at < m.created_at)))::int
  from public.ovalia_times m where m.board = p_board and m.player = p_player
$$;

-- envoie un temps ; le meilleur de chaque pilote est gardé, avec son fantôme (code « OVG1. », les 20 premiers seulement)
create or replace function public.ovalia_submit_time(p_secret text, p_board text, p_t_ms int, p_ghost text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); m text[]; ref int; old int; better boolean; g text := p_ghost; rk int;
begin
  perform public.ovalia_hit('t:' || pid, 30, 60);
  perform public.ovalia_hit('t', 1500, 60);
  m := regexp_match(coalesce(p_board, ''), '^(?:tt|wk:([0-9]{6})):([a-z0-9_]{1,24}):([a-z0-9_]{1,24})$');
  if m is null then raise exception 'ovalia:board'; end if;
  if m[1] is not null and not public.ovalia_week_ok(m[1]::int) then raise exception 'ovalia:week'; end if;
  select ref_ms into ref from public.ovalia_refs where board = m[2] || ':' || m[3];
  if ref is null then raise exception 'ovalia:board'; end if;
  if p_t_ms is null or p_t_ms < greatest(5000, (ref * 0.55)::int) or p_t_ms > 900000 then raise exception 'ovalia:time'; end if;
  if g is not null and (char_length(g) > 40000 or g !~ '^OVG1\.[A-Za-z0-9_-]+$') then g := null; end if;
  if g is not null and pg_total_relation_size('public.ovalia_times') > 100 * 1024 * 1024 then g := null; end if;          -- place occupée : le temps compte, le fantôme n'est pas gardé
  select t_ms into old from public.ovalia_times where board = p_board and player = pid;
  better := old is null or p_t_ms < old;
  if better then
    insert into public.ovalia_times (board, player, t_ms, ghost, created_at) values (p_board, pid, p_t_ms, g, now())
    on conflict (board, player) do update set t_ms = excluded.t_ms, ghost = excluded.ghost, created_at = excluded.created_at;
    -- fantômes : seulement ceux du haut du tableau
    update public.ovalia_times o set ghost = null
    from (select player, row_number() over (order by t_ms, created_at) as r from public.ovalia_times where board = p_board) x
    where o.board = p_board and o.player = x.player and x.r > 20 and o.ghost is not null;
  end if;
  rk := public.ovalia_rank_of(p_board, pid);
  return jsonb_build_object('best', least(coalesce(old, p_t_ms), p_t_ms), 'improved', better, 'rank', rk,
    'total', (select count(*) from public.ovalia_times where board = p_board));
end $$;

-- un tableau : les meilleurs (20 par défaut, 50 au plus) et, avec un code, la place du pilote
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
  return jsonb_build_object('top', top, 'me', me, 'total', (select count(*) from public.ovalia_times where board = p_board));
end $$;

-- le fantôme d'un pilote dans un tableau
create or replace function public.ovalia_ghost(p_board text, p_player uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  perform public.ovalia_hit('g', 3000, 60);
  select p.name, o.t_ms, o.ghost into r from public.ovalia_times o join public.ovalia_players p on p.id = o.player where o.board = p_board and o.player = p_player;
  if r.ghost is null then return null; end if;
  return jsonb_build_object('n', r.name, 't', r.t_ms, 'g', r.ghost);
end $$;

-- ---------------------------------------------------------------------------------------------------------------------
-- défis de la semaine : médailles des trois défis (la meilleure de chaque est gardée), chrono en départage
-- ---------------------------------------------------------------------------------------------------------------------
create or replace function public.ovalia_week_board(p_week int, p_limit int default 20, p_secret text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid; top jsonb; me jsonb := null;
begin
  perform public.ovalia_hit('b', 6000, 60);
  select coalesce(jsonb_agg(jsonb_build_object('r', r, 'n', name, 's', score, 'm', m, 't', tt_ms) order by r), '[]'::jsonb) into top from (
    select row_number() over (order by w.score desc, w.tt_ms nulls last, w.updated_at) as r, p.name, w.score, w.m, w.tt_ms
    from public.ovalia_weeks w join public.ovalia_players p on p.id = w.player where w.week = p_week
    order by w.score desc, w.tt_ms nulls last, w.updated_at limit greatest(0, least(coalesce(p_limit, 20), 50))
  ) x;
  if p_secret is not null then
    begin pid := public.ovalia_who(p_secret); exception when others then pid := null; end;
    if pid is not null then
      select jsonb_build_object('r', 1 + (select count(*) from public.ovalia_weeks o where o.week = p_week and (o.score > w.score or (o.score = w.score and
          (coalesce(o.tt_ms, 2147483647) < coalesce(w.tt_ms, 2147483647) or (coalesce(o.tt_ms, 2147483647) = coalesce(w.tt_ms, 2147483647) and o.updated_at < w.updated_at)))))::int,
        's', w.score, 'm', w.m, 't', w.tt_ms) into me from public.ovalia_weeks w where w.week = p_week and w.player = pid;
    end if;
  end if;
  return jsonb_build_object('top', top, 'me', me, 'total', (select count(*) from public.ovalia_weeks where week = p_week));
end $$;

create or replace function public.ovalia_week_submit(p_secret text, p_week int, p_m int[], p_tt_ms int default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); o record; nm smallint[]; tt int := p_tt_ms;
begin
  perform public.ovalia_hit('w:' || pid, 30, 60);
  if not public.ovalia_week_ok(p_week) then raise exception 'ovalia:week'; end if;
  if p_m is null or array_length(p_m, 1) <> 3 or exists (select 1 from unnest(p_m) v where v is null or v < 0 or v > 3) then raise exception 'ovalia:medals'; end if;
  if tt is not null and (tt < 5000 or tt > 900000) then tt := null; end if;
  select * into o from public.ovalia_weeks where week = p_week and player = pid;
  if o.player is null then nm := p_m::smallint[];
  else
    nm := array[greatest(o.m[1], p_m[1]), greatest(o.m[2], p_m[2]), greatest(o.m[3], p_m[3])]::smallint[];
    tt := case when o.tt_ms is null then tt when tt is null then o.tt_ms else least(o.tt_ms, tt) end;
  end if;
  insert into public.ovalia_weeks (week, player, m, score, tt_ms, updated_at) values (p_week, pid, nm, nm[1] + nm[2] + nm[3], tt, now())
  on conflict (week, player) do update set m = excluded.m, score = excluded.score, tt_ms = excluded.tt_ms,
    updated_at = case when excluded.score <> public.ovalia_weeks.score or excluded.tt_ms is distinct from public.ovalia_weeks.tt_ms then now() else public.ovalia_weeks.updated_at end;
  return public.ovalia_week_board(p_week, 0, p_secret);
end $$;

-- ---------------------------------------------------------------------------------------------------------------------
-- sauvegarde en ligne : une par pilote, avec un numéro de version (on n'écrase pas une version qu'on n'a pas vue)
-- ---------------------------------------------------------------------------------------------------------------------
create or replace function public.ovalia_save_put(p_secret text, p_data text, p_rev int, p_label text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); o record; lab text := left(coalesce(p_label, ''), 120);
begin
  perform public.ovalia_hit('s:' || pid, 30, 3600);
  perform public.ovalia_hit('s', 3000, 3600);
  if p_data is null or char_length(p_data) < 10 or char_length(p_data) > 1500000 then raise exception 'ovalia:size'; end if;
  select rev, updated_at, label into o from public.ovalia_saves where player = pid;
  if o.rev is null then
    if pg_total_relation_size('public.ovalia_saves') > 120 * 1024 * 1024 then raise exception 'ovalia:full'; end if;
    insert into public.ovalia_saves (player, data, rev, label, updated_at) values (pid, p_data, 1, lab, now());
    return jsonb_build_object('rev', 1, 'at', now());
  end if;
  if p_rev is distinct from o.rev and p_rev is distinct from -1 then          -- -1 : remplacer quand même (choix du joueur)
    return jsonb_build_object('conflict', true, 'rev', o.rev, 'at', o.updated_at, 'label', o.label);
  end if;
  update public.ovalia_saves set data = p_data, rev = o.rev + 1, label = lab, updated_at = now() where player = pid;
  return jsonb_build_object('rev', o.rev + 1, 'at', now());
end $$;

create or replace function public.ovalia_save_get(p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); o record;
begin
  perform public.ovalia_hit('sg:' || pid, 60, 3600);
  select data, rev, updated_at, label into o from public.ovalia_saves where player = pid;
  if o.rev is null then return null; end if;
  return jsonb_build_object('data', o.data, 'rev', o.rev, 'at', o.updated_at, 'label', o.label);
end $$;

-- ---------------------------------------------------------------------------------------------------------------------
-- droits : seules les fonctions de l'API sont appelables, par la clé publique du jeu
-- ---------------------------------------------------------------------------------------------------------------------
revoke all on function public.ovalia_hit(text, int, int), public.ovalia_hash(text), public.ovalia_who(text), public.ovalia_name_ok(text),
  public.ovalia_week_now(), public.ovalia_week_ok(int), public.ovalia_rank_of(text, uuid),
  public.ovalia_register(text, text), public.ovalia_me(text), public.ovalia_forget(text),
  public.ovalia_submit_time(text, text, int, text), public.ovalia_board(text, int, text), public.ovalia_ghost(text, uuid),
  public.ovalia_week_submit(text, int, int[], int), public.ovalia_week_board(int, int, text),
  public.ovalia_save_put(text, text, int, text), public.ovalia_save_get(text) from public, anon, authenticated;
grant execute on function public.ovalia_register(text, text), public.ovalia_me(text), public.ovalia_forget(text),
  public.ovalia_submit_time(text, text, int, text), public.ovalia_board(text, int, text), public.ovalia_ghost(text, uuid),
  public.ovalia_week_submit(text, int, int[], int), public.ovalia_week_board(int, int, text),
  public.ovalia_save_put(text, text, int, text), public.ovalia_save_get(text), public.ovalia_week_now() to anon, authenticated;
insert into public.ovalia_refs (board, ref_ms) values
  ('kart:kart1',29000), ('kart:kart2',42500), ('kart:kart3',36500), ('kart:kart4',35500), ('kart:kart5',44500), ('kart:kart6',43000), ('kart:kart7',42000), ('late:short',26000),
  ('late:fnight',23400), ('late:paper',28080), ('late:oldcon',32240), ('late:inter',36920), ('late:bowl',19240), ('stock:short',25000), ('stock:inter',35500), ('stock:super',55000),
  ('stock:tri',48400), ('stock:roval',39000), ('stock:road',59600), ('stock:eight',51000), ('stock:fnight',22500), ('stock:paper',27000), ('stock:oldcon',31000), ('stock:giant',67000),
  ('stock:interc',40000), ('stock:rovalin',50000), ('stock:roads',45500), ('stock:roadl',75000), ('stock:vallon',54000), ('stock:bowl',18500), ('stock:desert',60500), ('stock:brique',55000),
  ('stock:mont',93000), ('stock:pont',72000), ('mod:dirt',24010), ('mod:dirtlong',31360), ('mod:dirt3',18130), ('mod:dirt4',33320), ('truck:short',27000), ('truck:inter',38340),
  ('truck:tri',52272), ('truck:dirt',26460), ('truck:eight',55080), ('truck:fnight',24300), ('truck:paper',29160), ('truck:interc',43200), ('truck:dirtlong',34560), ('truck:bowl',19980),
  ('truck:brique',59400), ('truck:dirt4',36720), ('retro:short',28500), ('retro:inter',40470), ('retro:super',62700), ('retro:tri',55176), ('retro:eight',58140), ('retro:oldcon',35340),
  ('retro:paper',30780), ('retro:giant',76380), ('retro:bowl',21090), ('retro:brique',62700), ('sprint:dirt',23275), ('sprint:dirtlong',30400), ('sprint:short',23750), ('sprint:fnight',21375),
  ('sprint:dirt3',17575), ('sprint:dirt4',32300), ('gt:road',57216), ('gt:roads',43680), ('gt:roadl',72000), ('gt:roval',37440), ('gt:rovalin',48000), ('gt:vallon',51840),
  ('gt:city',44160), ('gt:corniche',61440), ('gt:col',63360), ('gt:urbain',59520), ('gt:viaduc',60000), ('gt:desert',58080), ('gt:foret',42720), ('gt:port',54240),
  ('gt:ring',113280), ('gt:sarthe',112320), ('gt:mont',89280), ('gt:riviera',63360), ('gt:pont',69120), ('endu:road',56024), ('endu:roadl',70500), ('endu:vallon',50760),
  ('endu:corniche',60160), ('endu:roval',36660), ('endu:rovalin',47000), ('endu:roads',42770), ('endu:desert',56870), ('endu:viaduc',58750), ('endu:col',62040), ('endu:sarthe',109980),
  ('endu:ring',110920), ('endu:mont',87420), ('endu:pont',67680), ('indy:inter',31595), ('indy:super',48950), ('indy:tri',43076), ('indy:giant',59630), ('indy:interc',35600),
  ('indy:road',53044), ('indy:roads',40495), ('indy:corniche',56960), ('indy:desert',53845), ('indy:urbain',55180), ('indy:port',50285), ('indy:bowl',16465), ('indy:brique',48950),
  ('indy:riviera',58740), ('gp:road',50660), ('gp:roads',38675), ('gp:roadl',63750), ('gp:vallon',45900), ('gp:city',39100), ('gp:corniche',54400), ('gp:rovalin',42500),
  ('gp:urbain',52700), ('gp:viaduc',53125), ('gp:desert',51425), ('gp:port',48025), ('gp:col',56100), ('gp:riviera',56100), ('gp:ring',100300), ('gp:mont',79050),
  ('gp:pont',61200), ('hyper:road',51256), ('hyper:roval',33540), ('hyper:roads',39130), ('hyper:roadl',64500), ('hyper:rovalin',43000), ('hyper:vallon',46440), ('hyper:city',39560),
  ('hyper:corniche',55040), ('hyper:col',56760), ('hyper:viaduc',53750), ('hyper:desert',52030), ('hyper:foret',38270), ('hyper:port',48590), ('hyper:urbain',53320), ('hyper:sarthe',100620),
  ('hyper:ring',101480), ('hyper:mont',79980), ('hyper:pont',61920), ('legends:short',30000), ('legends:fnight',27000), ('legends:paper',32400), ('legends:oldcon',37200), ('legends:bowl',22200),
  ('midget:dirt',25480), ('midget:dirtlong',33280), ('midget:short',26000), ('midget:fnight',23400), ('midget:dirt3',19240), ('midget:dirt4',35360), ('smod:short',24750), ('smod:inter',35145),
  ('smod:oldcon',30690), ('smod:fnight',22275), ('rx:rx1',30000), ('rx:rx2',39000), ('rx:rx3',35500), ('rx:rx4',30000), ('drift:roads',50050), ('drift:vallon',59400),
  ('drift:road',65560), ('drift:city',50600), ('drift:corniche',70400), ('drift:port',62150), ('drift:glace',42350), ('drift:urbain',68200), ('drift:drift',49500), ('drift:mont',102300),
  ('fe:urbain',56420), ('fe:city',41860), ('fe:port',51415), ('fe:corniche',58240), ('fe:roads',41405), ('fe:rovalin',45500), ('fe:riviera',60060), ('derby:eight',76500),
  ('derby:lawn',15169), ('derby:dirt',36750), ('derby:derbyarena',24500), ('derby:stadium',25394), ('derby:dirt3',27750), ('mower:lawn',18000), ('mower:kart1',38522), ('mower:kart2',56455),
  ('mower:kart3',48485), ('monster:dirtlong',40640), ('monster:dirt',31115), ('monster:rx1',37353), ('monster:stadium',21500), ('monster:rx2',48559), ('monster:rx3',44201), ('monster:rx4',37353),
  ('monster:dirt4',43180), ('freg:vallon',51840), ('freg:roads',43680), ('freg:corniche',61440), ('freg:pont',69120), ('freg:urbain',59520)
on conflict (board) do update set ref_ms = excluded.ref_ms;
