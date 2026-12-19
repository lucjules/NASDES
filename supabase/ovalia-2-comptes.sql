-- =====================================================================================================================
-- OVALIA en ligne · étape 2 : comptes (pseudo + mot de passe, code de secours), plusieurs appareils, amis, messages,
-- présence (qui est en ligne, dans quel salon) et invitations.
--
-- À passer APRÈS ovalia-1-en-ligne.sql. Même règle : tout commence par « ovalia_ », rien de Trackigami n'est lu ni modifié
-- (pas de Supabase Auth : les comptes d'OVALIA sont à part).
--
-- Comptes :
--   - un pilote (étape 1) devient un COMPTE quand il reçoit un mot de passe (bcrypt, coût 8) ; son pseudo sert d'identifiant ;
--   - chaque appareil garde son propre jeton (26 lettres et chiffres tirés au hasard par le jeu, base : empreinte SHA-256),
--     créé à la connexion : se déconnecter n'efface que celui de l'appareil ;
--   - un CODE DE SECOURS (16 caractères, tiré par la base, montré une seule fois) remplace le mot de passe oublié ;
--   - 10 essais faux de suite (mot de passe ou code de secours) : compte bloqué 15 minutes ; plafonds de cadence en plus ;
--   - les erreurs qui doivent compter un essai faux sont RENDUES ({ "err": "…" }) au lieu d'être levées (une erreur levée
--     annulerait le compteur).
-- Amis : demande, acceptation, retrait ; 200 au plus. Messages : invitations, demandes d'ami, « X a battu ton temps » ;
-- les 100 derniers sont gardés. Présence : le jeu se signale toutes les minutes (menu, course, salon) ; le code du salon
-- n'est montré qu'aux amis.
-- Rejouable : create … if not exists / create or replace.
-- =====================================================================================================================

alter table public.ovalia_players
  add column if not exists pass_hash text,
  add column if not exists rescue_hash bytea,
  add column if not exists fail_n int not null default 0,
  add column if not exists fail_until timestamptz,
  add column if not exists st text,
  add column if not exists st_room text,
  add column if not exists st_at timestamptz;

create table if not exists public.ovalia_sessions (
  token_hash bytea primary key,
  player uuid not null references public.ovalia_players (id) on delete cascade,
  created_at timestamptz not null default now(),
  seen_at timestamptz not null default now()
);
create index if not exists ovalia_sessions_player on public.ovalia_sessions (player, seen_at desc);

create table if not exists public.ovalia_friends (
  a uuid not null references public.ovalia_players (id) on delete cascade,          -- celui qui a demandé
  b uuid not null references public.ovalia_players (id) on delete cascade,          -- celui qui a reçu la demande
  ok boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (a, b),
  constraint ovalia_friends_self_ck check (a <> b)
);
create index if not exists ovalia_friends_b on public.ovalia_friends (b);

create table if not exists public.ovalia_inbox (
  id bigint generated always as identity primary key,
  player uuid not null references public.ovalia_players (id) on delete cascade,     -- destinataire
  src uuid references public.ovalia_players (id) on delete cascade,                 -- auteur
  kind text not null constraint ovalia_inbox_kind_ck check (kind in ('inv', 'beat', 'req', 'acc')),
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists ovalia_inbox_player on public.ovalia_inbox (player, created_at desc);
create index if not exists ovalia_inbox_src on public.ovalia_inbox (src);

alter table public.ovalia_sessions enable row level security;
alter table public.ovalia_friends enable row level security;
alter table public.ovalia_inbox enable row level security;
revoke all on table public.ovalia_sessions, public.ovalia_friends, public.ovalia_inbox from anon, authenticated, public;

-- ---------------------------------------------------------------------------------------------------------------------
-- outils internes
-- ---------------------------------------------------------------------------------------------------------------------

-- le pilote d'un jeton : celui de l'étape 1 (créé sur l'appareil d'origine) ou celui d'une connexion
create or replace function public.ovalia_who(p_secret text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare h bytea := public.ovalia_hash(p_secret); pid uuid; seen timestamptz;
begin
  select id, seen_at into pid, seen from public.ovalia_players where secret_hash = h;
  if pid is null then
    select s.player, s.seen_at into pid, seen from public.ovalia_sessions s where s.token_hash = h;
    if pid is null then raise exception 'ovalia:unknown'; end if;
    if seen < now() - interval '1 hour' then
      update public.ovalia_sessions set seen_at = now() where token_hash = h;
      update public.ovalia_players set seen_at = now() where id = pid;
    end if;
    return pid;
  end if;
  if seen < now() - interval '1 hour' then update public.ovalia_players set seen_at = now() where id = pid; end if;
  return pid;
end $$;

create or replace function public.ovalia_pass_ok(p_pass text) returns void
language plpgsql immutable security definer set search_path = '' as $$
begin
  if p_pass is null or char_length(p_pass) < 6 or char_length(p_pass) > 72 then raise exception 'ovalia:pass'; end if;
end $$;

-- code de secours : 16 caractères sans I, O, 0 ni 1 (80 bits)
create or replace function public.ovalia_rescue_make() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare b bytea := extensions.gen_random_bytes(16); a text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; s text := ''; i int;
begin
  for i in 0..15 loop s := s || substr(a, (get_byte(b, i) & 31) + 1, 1); end loop;
  return s;
end $$;

create or replace function public.ovalia_rescue_hash(p_code text) returns bytea
language plpgsql immutable security definer set search_path = '' as $$
declare c text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  if c !~ '^[A-HJ-NP-Z2-9]{16}$' then return null; end if;
  return extensions.digest(c, 'sha256');
end $$;

-- un essai faux : compté ; au 10e de suite, 15 minutes de blocage
create or replace function public.ovalia_fail(p_player uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.ovalia_players set
    fail_until = case when fail_n >= 9 then now() + interval '15 minutes' else fail_until end,
    fail_n = case when fail_n >= 9 then 0 else fail_n + 1 end
  where id = p_player;
end $$;

-- nouvelle connexion sur un appareil (au plus 10 appareils par compte : les plus anciens sont déconnectés)
create or replace function public.ovalia_session_add(p_player uuid, p_secret text) returns void
language plpgsql security definer set search_path = '' as $$
declare h bytea := public.ovalia_hash(p_secret);
begin
  if exists (select 1 from public.ovalia_players where secret_hash = h) then raise exception 'ovalia:secret'; end if;
  insert into public.ovalia_sessions (token_hash, player) values (h, p_player)
  on conflict (token_hash) do update set player = excluded.player, created_at = now(), seen_at = now();
  delete from public.ovalia_sessions where player = p_player and token_hash not in
    (select token_hash from public.ovalia_sessions where player = p_player order by seen_at desc limit 10);
end $$;

-- ce que le jeu sait de son pilote
create or replace function public.ovalia_card(p_player uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'name', p.name, 'acc', p.pass_hash is not null,
    'save', case when s.rev is null then null else jsonb_build_object('rev', s.rev, 'at', s.updated_at, 'label', s.label) end)
  from public.ovalia_players p left join public.ovalia_saves s on s.player = p.id where p.id = p_player
$$;

-- un message (les 100 derniers sont gardés)
create or replace function public.ovalia_mail(p_to uuid, p_src uuid, p_kind text, p_data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.ovalia_inbox (player, src, kind, data) values (p_to, p_src, p_kind, coalesce(p_data, '{}'::jsonb));
  if random() < 0.2 then
    delete from public.ovalia_inbox where player = p_to and id not in (select id from public.ovalia_inbox where player = p_to order by created_at desc limit 100);
  end if;
end $$;

create or replace function public.ovalia_friend_of(p_a uuid, p_b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.ovalia_friends where ok and ((a = p_a and b = p_b) or (a = p_b and b = p_a)))
$$;

-- ---------------------------------------------------------------------------------------------------------------------
-- comptes
-- ---------------------------------------------------------------------------------------------------------------------

-- le pseudo est-il libre ?
create or replace function public.ovalia_name_free(p_name text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare n text := public.ovalia_name_ok(p_name);
begin
  perform public.ovalia_hit('nf', 6000, 60);
  return not exists (select 1 from public.ovalia_players where lower(name) = lower(n));
end $$;

-- crée le compte : un nouveau pilote, ou celui de l'appareil (étape 1) qui reçoit un mot de passe ; rend le code de secours
create or replace function public.ovalia_account_create(p_secret text, p_name text, p_pass text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare h bytea := public.ovalia_hash(p_secret); n text := public.ovalia_name_ok(p_name); pid uuid; ph text; code text;
begin
  perform public.ovalia_pass_ok(p_pass);
  select id, pass_hash into pid, ph from public.ovalia_players where secret_hash = h;
  if pid is null then select s.player into pid from public.ovalia_sessions s where s.token_hash = h; end if;
  if pid is not null and ph is null then select pass_hash into ph from public.ovalia_players where id = pid; end if;
  if ph is not null then raise exception 'ovalia:has-pass'; end if;
  perform public.ovalia_hit('acc', 300, 3600);
  code := public.ovalia_rescue_make();
  begin
    if pid is null then
      insert into public.ovalia_players (secret_hash, name, pass_hash, rescue_hash)
      values (h, n, extensions.crypt(p_pass, extensions.gen_salt('bf', 8)), extensions.digest(code, 'sha256')) returning id into pid;
    else
      perform public.ovalia_hit('ren:' || pid, 20, 3600);
      update public.ovalia_players set name = n, pass_hash = extensions.crypt(p_pass, extensions.gen_salt('bf', 8)),
        rescue_hash = extensions.digest(code, 'sha256'), fail_n = 0, fail_until = null, seen_at = now() where id = pid;
    end if;
  exception when unique_violation then raise exception 'ovalia:name-taken';
  end;
  return public.ovalia_card(pid) || jsonb_build_object('rescue', code);
end $$;

-- se connecter sur cet appareil (p_secret : le jeton tout neuf de l'appareil)
create or replace function public.ovalia_login(p_secret text, p_name text, p_pass text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r record; n text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
begin
  perform public.ovalia_hash(p_secret);
  perform public.ovalia_hit('lg', 600, 60);
  perform public.ovalia_hit('lg:' || lower(left(n, 24)), 30, 3600);
  select id, pass_hash, fail_until into r from public.ovalia_players where lower(name) = lower(n);
  if r.id is null or r.pass_hash is null then return jsonb_build_object('err', 'login'); end if;
  if r.fail_until is not null and r.fail_until > now() then return jsonb_build_object('err', 'locked'); end if;
  if p_pass is null or extensions.crypt(p_pass, r.pass_hash) <> r.pass_hash then perform public.ovalia_fail(r.id); return jsonb_build_object('err', 'login'); end if;
  update public.ovalia_players set fail_n = 0, fail_until = null, seen_at = now() where id = r.id;
  perform public.ovalia_session_add(r.id, p_secret);
  return public.ovalia_card(r.id);
end $$;

-- mot de passe oublié : le code de secours en donne un nouveau (et un nouveau code de secours) et connecte l'appareil
create or replace function public.ovalia_rescue(p_secret text, p_name text, p_code text, p_pass text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r record; n text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')); rh bytea := public.ovalia_rescue_hash(p_code); code text;
begin
  perform public.ovalia_hash(p_secret);
  perform public.ovalia_pass_ok(p_pass);
  perform public.ovalia_hit('rs', 300, 60);
  perform public.ovalia_hit('rs:' || lower(left(n, 24)), 20, 3600);
  select id, rescue_hash, fail_until into r from public.ovalia_players where lower(name) = lower(n);
  if r.id is null or r.rescue_hash is null then return jsonb_build_object('err', 'rescue'); end if;
  if r.fail_until is not null and r.fail_until > now() then return jsonb_build_object('err', 'locked'); end if;
  if rh is null or rh <> r.rescue_hash then perform public.ovalia_fail(r.id); return jsonb_build_object('err', 'rescue'); end if;
  code := public.ovalia_rescue_make();
  update public.ovalia_players set pass_hash = extensions.crypt(p_pass, extensions.gen_salt('bf', 8)), rescue_hash = extensions.digest(code, 'sha256'),
    fail_n = 0, fail_until = null, seen_at = now() where id = r.id;
  perform public.ovalia_session_add(r.id, p_secret);
  return public.ovalia_card(r.id) || jsonb_build_object('rescue', code);
end $$;

-- changer de mot de passe (l'ancien est demandé)
create or replace function public.ovalia_pass_set(p_secret text, p_old text, p_new text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); r record;
begin
  perform public.ovalia_pass_ok(p_new);
  perform public.ovalia_hit('ps:' || pid, 20, 3600);
  select pass_hash, fail_until into r from public.ovalia_players where id = pid;
  if r.pass_hash is null then raise exception 'ovalia:no-pass'; end if;
  if r.fail_until is not null and r.fail_until > now() then return jsonb_build_object('err', 'locked'); end if;
  if p_old is null or extensions.crypt(p_old, r.pass_hash) <> r.pass_hash then perform public.ovalia_fail(pid); return jsonb_build_object('err', 'pass-wrong'); end if;
  update public.ovalia_players set pass_hash = extensions.crypt(p_new, extensions.gen_salt('bf', 8)), fail_n = 0 where id = pid;
  return jsonb_build_object('ok', true);
end $$;

-- nouveau code de secours (le mot de passe est demandé) ; l'ancien ne marche plus
create or replace function public.ovalia_rescue_new(p_secret text, p_pass text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); r record; code text;
begin
  perform public.ovalia_hit('rn:' || pid, 20, 3600);
  select pass_hash, fail_until into r from public.ovalia_players where id = pid;
  if r.pass_hash is null then raise exception 'ovalia:no-pass'; end if;
  if r.fail_until is not null and r.fail_until > now() then return jsonb_build_object('err', 'locked'); end if;
  if p_pass is null or extensions.crypt(p_pass, r.pass_hash) <> r.pass_hash then perform public.ovalia_fail(pid); return jsonb_build_object('err', 'pass-wrong'); end if;
  code := public.ovalia_rescue_make();
  update public.ovalia_players set rescue_hash = extensions.digest(code, 'sha256'), fail_n = 0 where id = pid;
  return jsonb_build_object('rescue', code);
end $$;

-- se déconnecter sur cet appareil : son jeton ne marche plus (le compte et les autres appareils restent)
create or replace function public.ovalia_logout(p_secret text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare h bytea := public.ovalia_hash(p_secret); pid uuid;
begin
  delete from public.ovalia_sessions where token_hash = h;
  if found then return true; end if;
  select id into pid from public.ovalia_players where secret_hash = h and pass_hash is not null;
  if pid is not null then update public.ovalia_players set secret_hash = extensions.gen_random_bytes(32) where id = pid; end if;          -- jeton d'origine : remplacé par un jeton que personne n'a
  return true;
end $$;

-- supprimer le compte et tout ce qu'il a envoyé (le mot de passe est demandé)
create or replace function public.ovalia_account_delete(p_secret text, p_pass text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); r record;
begin
  perform public.ovalia_hit('del:' || pid, 20, 3600);
  select pass_hash, fail_until into r from public.ovalia_players where id = pid;
  if r.pass_hash is not null then
    if r.fail_until is not null and r.fail_until > now() then return jsonb_build_object('err', 'locked'); end if;
    if p_pass is null or extensions.crypt(p_pass, r.pass_hash) <> r.pass_hash then perform public.ovalia_fail(pid); return jsonb_build_object('err', 'pass-wrong'); end if;
  end if;
  delete from public.ovalia_players where id = pid;
  return jsonb_build_object('ok', true);
end $$;

-- étape 1 : créer son pilote ou changer de pseudo ; un appareil connecté (jeton de session) renomme son compte au lieu d'en créer un autre
create or replace function public.ovalia_register(p_secret text, p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare h bytea := public.ovalia_hash(p_secret); n text := public.ovalia_name_ok(p_name); pid uuid;
begin
  select id into pid from public.ovalia_players where secret_hash = h;
  if pid is null then select s.player into pid from public.ovalia_sessions s where s.token_hash = h; end if;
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

-- étape 1 : « tout effacer » sans mot de passe ; un compte passe par ovalia_account_delete
create or replace function public.ovalia_forget(p_secret text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret);
begin
  if exists (select 1 from public.ovalia_players where id = pid and pass_hash is not null) then raise exception 'ovalia:need-pass'; end if;
  delete from public.ovalia_players where id = pid;
  return true;
end $$;

-- le pilote d'un jeton (avec « acc » : c'est un compte)
create or replace function public.ovalia_me(p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid;
begin
  perform public.ovalia_hit('me', 3000, 3600);
  pid := public.ovalia_who(p_secret);
  return public.ovalia_card(pid);
end $$;

-- ---------------------------------------------------------------------------------------------------------------------
-- amis
-- ---------------------------------------------------------------------------------------------------------------------

-- demande d'ami par pseudo (si l'autre l'avait déjà demandé : vous êtes amis tout de suite) ; rend { k : 'ok' | 'out', id, name }
create or replace function public.ovalia_friend_add(p_secret text, p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); n text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')); t record; f record;
begin
  perform public.ovalia_hit('fa:' || pid, 30, 3600);
  select id, name into t from public.ovalia_players where lower(name) = lower(n);
  if t.id is null then raise exception 'ovalia:no-player'; end if;
  if t.id = pid then raise exception 'ovalia:self'; end if;
  select * into f from public.ovalia_friends where (a = pid and b = t.id) or (a = t.id and b = pid);
  if f.a is not null then
    if f.ok or f.a = pid then return jsonb_build_object('k', case when f.ok then 'ok' else 'out' end, 'id', t.id, 'name', t.name); end if;
    update public.ovalia_friends set ok = true where a = t.id and b = pid;
    perform public.ovalia_mail(t.id, pid, 'acc', '{}'::jsonb);
    return jsonb_build_object('k', 'ok', 'id', t.id, 'name', t.name);
  end if;
  if (select count(*) from public.ovalia_friends where a = pid or b = pid) >= 200 then raise exception 'ovalia:friends-full'; end if;
  insert into public.ovalia_friends (a, b) values (pid, t.id);
  perform public.ovalia_mail(t.id, pid, 'req', '{}'::jsonb);
  return jsonb_build_object('k', 'out', 'id', t.id, 'name', t.name);
end $$;

-- répondre à une demande
create or replace function public.ovalia_friend_answer(p_secret text, p_id uuid, p_ok boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret);
begin
  perform public.ovalia_hit('fr:' || pid, 120, 3600);
  if not exists (select 1 from public.ovalia_friends where a = p_id and b = pid and not ok) then return false; end if;
  if p_ok then
    update public.ovalia_friends set ok = true where a = p_id and b = pid;
    perform public.ovalia_mail(p_id, pid, 'acc', '{}'::jsonb);
  else
    delete from public.ovalia_friends where a = p_id and b = pid;
  end if;
  delete from public.ovalia_inbox where player = pid and src = p_id and kind = 'req';
  return true;
end $$;

-- retirer un ami (ou annuler sa demande)
create or replace function public.ovalia_friend_del(p_secret text, p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret);
begin
  perform public.ovalia_hit('fr:' || pid, 120, 3600);
  delete from public.ovalia_friends where (a = pid and b = p_id) or (a = p_id and b = pid);
  return true;
end $$;

-- la liste : amis (k = 'ok'), demandes reçues ('in') et envoyées ('out') ; « on » : vu dans les 150 dernières secondes
create or replace function public.ovalia_friends(p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); res jsonb;
begin
  perform public.ovalia_hit('fl:' || pid, 120, 60);
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'n', x.name, 'k', x.k, 'on', x.onl, 's', case when x.onl then x.st end,
      'room', case when x.onl and x.k = 'ok' then x.st_room end, 'seen', x.seen_at) order by x.onl desc, x.k, lower(x.name)), '[]'::jsonb) into res
  from (
    select p.id, p.name, case when f.ok then 'ok' when f.a = pid then 'out' else 'in' end as k, p.st, p.st_room, p.seen_at,
      coalesce(p.st_at > now() - interval '150 seconds', false) as onl
    from public.ovalia_friends f join public.ovalia_players p on p.id = case when f.a = pid then f.b else f.a end
    where f.a = pid or f.b = pid limit 200
  ) x;
  return res;
end $$;

-- ---------------------------------------------------------------------------------------------------------------------
-- présence, messages, invitations
-- ---------------------------------------------------------------------------------------------------------------------

-- le jeu se signale (menu, solo, course, salon + son code) ; rend les nouvelles : messages non lus, invitations récentes, amis en ligne
create or replace function public.ovalia_ping(p_secret text, p_st text default 'menu', p_room text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); s text := case when p_st in ('menu', 'solo', 'race', 'room') then p_st else 'menu' end;
  rm text := case when p_room ~ '^[A-HJ-NP-Z2-9]{6}$' then p_room end; inv jsonb;
begin
  perform public.ovalia_hit('pg:' || pid, 12, 60);
  update public.ovalia_players set st = s, st_room = rm, st_at = now(), seen_at = now() where id = pid;
  select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'n', p.name, 'p', p.id, 'd', i.data, 'at', i.created_at) order by i.created_at desc), '[]'::jsonb) into inv
  from public.ovalia_inbox i join public.ovalia_players p on p.id = i.src
  where i.player = pid and i.kind = 'inv' and i.read_at is null and i.created_at > now() - interval '15 minutes';
  return jsonb_build_object(
    'unread', (select count(*) from public.ovalia_inbox where player = pid and read_at is null),
    'req', (select count(*) from public.ovalia_friends where b = pid and not ok),
    'on', (select count(*) from public.ovalia_friends f join public.ovalia_players p on p.id = case when f.a = pid then f.b else f.a end
           where f.ok and (f.a = pid or f.b = pid) and p.st_at > now() - interval '150 seconds'),
    'inv', inv);
end $$;

-- les 40 derniers messages ; ils sont ensuite marqués lus (« new » : pas encore vu)
create or replace function public.ovalia_inbox_get(p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); res jsonb;
begin
  perform public.ovalia_hit('ib:' || pid, 60, 60);
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'k', x.kind, 'n', x.name, 'p', x.src, 'd', x.data, 'at', x.created_at, 'new', x.read_at is null) order by x.created_at desc), '[]'::jsonb) into res
  from (select i.id, i.kind, p.name, i.src, i.data, i.created_at, i.read_at from public.ovalia_inbox i left join public.ovalia_players p on p.id = i.src
        where i.player = pid order by i.created_at desc limit 40) x;
  update public.ovalia_inbox set read_at = now() where player = pid and read_at is null;
  return res;
end $$;

-- inviter un ami dans son salon (une invitation non lue du même ami est remplacée)
create or replace function public.ovalia_invite(p_secret text, p_to uuid, p_code text, p_k text default null, p_t text default null) returns boolean
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret);
begin
  perform public.ovalia_hit('iv:' || pid, 40, 600);
  if p_code is null or p_code !~ '^[A-HJ-NP-Z2-9]{6}$' then raise exception 'ovalia:room'; end if;
  if not public.ovalia_friend_of(pid, p_to) then raise exception 'ovalia:not-friend'; end if;
  delete from public.ovalia_inbox where player = p_to and src = pid and kind = 'inv' and read_at is null;
  perform public.ovalia_mail(p_to, pid, 'inv', jsonb_build_object('c', p_code,
    'k', case when p_k ~ '^[a-z0-9_]{1,24}$' then p_k end, 't', case when p_t ~ '^[a-z0-9_]{1,24}$' then p_t end));
  return true;
end $$;

-- étape 1 + : un temps qui passe devant celui d'un ami le prévient (« X a battu ton temps »)
create or replace function public.ovalia_submit_time(p_secret text, p_board text, p_t_ms int, p_ghost text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); m text[]; ref int; old int; better boolean; g text := p_ghost; rk int; fr record;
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
-- droits
-- ---------------------------------------------------------------------------------------------------------------------
revoke all on function public.ovalia_pass_ok(text), public.ovalia_rescue_make(), public.ovalia_rescue_hash(text), public.ovalia_fail(uuid),
  public.ovalia_session_add(uuid, text), public.ovalia_card(uuid), public.ovalia_mail(uuid, uuid, text, jsonb), public.ovalia_friend_of(uuid, uuid),
  public.ovalia_name_free(text), public.ovalia_account_create(text, text, text), public.ovalia_login(text, text, text),
  public.ovalia_rescue(text, text, text, text), public.ovalia_pass_set(text, text, text), public.ovalia_rescue_new(text, text),
  public.ovalia_logout(text), public.ovalia_account_delete(text, text),
  public.ovalia_friend_add(text, text), public.ovalia_friend_answer(text, uuid, boolean), public.ovalia_friend_del(text, uuid), public.ovalia_friends(text),
  public.ovalia_ping(text, text, text), public.ovalia_inbox_get(text), public.ovalia_invite(text, uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.ovalia_name_free(text), public.ovalia_account_create(text, text, text), public.ovalia_login(text, text, text),
  public.ovalia_rescue(text, text, text, text), public.ovalia_pass_set(text, text, text), public.ovalia_rescue_new(text, text),
  public.ovalia_logout(text), public.ovalia_account_delete(text, text),
  public.ovalia_friend_add(text, text), public.ovalia_friend_answer(text, uuid, boolean), public.ovalia_friend_del(text, uuid), public.ovalia_friends(text),
  public.ovalia_ping(text, text, text), public.ovalia_inbox_get(text), public.ovalia_invite(text, uuid, text, text, text) to anon, authenticated;
