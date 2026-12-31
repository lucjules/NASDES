-- =====================================================================================================================
-- OVALIA en ligne · étape 5 : modération (signalements, blocages côté serveur), mot de passe renforcé,
-- révocation des autres sessions.
--
-- ⚠ NON APPLIQUÉ : ce fichier est livré avec le code client (filtre, blocage local, signalement local +
-- tentative d'envoi) mais n'a pas été passé sur le projet Supabase. À appliquer par le propriétaire du
-- projet, après les étapes 1 à 4, puis à vérifier (un signalement depuis le jeu doit arriver dans
-- ovalia_reports). Rejouable : create … if not exists / create or replace. Rien de Trackigami n'est touché.
--
-- Ce que ça change :
--   - ovalia_reports : les signalements de discussion (qui signale, pseudo visé, texte, code du salon).
--     Aucune lecture publique : la modération se fait dans le tableau de bord Supabase.
--   - ovalia_blocks : blocages côté serveur (le client bloque déjà localement ; cette table permettra
--     demain de couper aussi demandes d'ami et invitations côté base — pas encore branché dans le jeu).
--   - ovalia_pass_ok : 10 caractères au minimum pour un NOUVEAU mot de passe (création, changement,
--     récupération). Les mots de passe existants de 6 caractères continuent de marcher pour se connecter
--     (la connexion n'appelle pas cette fonction).
--   - ovalia_sessions_revoke_others : déconnecte tous les autres appareils (pas encore branché dans le jeu).
-- =====================================================================================================================

create table if not exists public.ovalia_reports (
  id bigint generated always as identity primary key,
  reporter uuid not null references public.ovalia_players (id) on delete cascade,
  target_name text not null check (char_length(target_name) between 1 and 24),
  body text not null check (char_length(body) between 1 and 80),
  room text not null default '' check (char_length(room) <= 8),
  created_at timestamptz not null default now(),
  handled_at timestamptz
);
create index if not exists ovalia_reports_created on public.ovalia_reports (created_at desc);
create index if not exists ovalia_reports_reporter on public.ovalia_reports (reporter, created_at desc);

create table if not exists public.ovalia_blocks (
  a uuid not null references public.ovalia_players (id) on delete cascade,          -- celui qui bloque
  b uuid not null references public.ovalia_players (id) on delete cascade,          -- celui qui est bloqué
  created_at timestamptz not null default now(),
  primary key (a, b),
  constraint ovalia_blocks_self_ck check (a <> b)
);

alter table public.ovalia_reports enable row level security;
alter table public.ovalia_blocks enable row level security;
revoke all on table public.ovalia_reports, public.ovalia_blocks from anon, authenticated, public;

-- signaler un message de discussion (le jeu l'appelle déjà ; échec silencieux tant que ce fichier n'est pas appliqué)
create or replace function public.ovalia_report(p_secret text, p_name text, p_text text, p_room text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); n int;
begin
  if p_name is null or char_length(trim(p_name)) < 1 or p_text is null or char_length(trim(p_text)) < 1 then
    raise exception 'ovalia:report';
  end if;
  select count(*) into n from public.ovalia_reports where reporter = pid and created_at > now() - interval '1 day';
  if n >= 20 then raise exception 'ovalia:rate'; end if;          -- plafond anti-abus : 20 signalements par jour
  insert into public.ovalia_reports (reporter, target_name, body, room)
  values (pid, left(trim(p_name), 24), left(trim(p_text), 80), left(coalesce(p_room, ''), 8));
  return jsonb_build_object('ok', true);
end $$;

-- bloquer / débloquer côté serveur, par pseudo exact (à brancher dans le jeu plus tard)
create or replace function public.ovalia_block(p_secret text, p_name text, p_on boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); tid uuid;
begin
  select id into tid from public.ovalia_players where lower(name) = lower(trim(coalesce(p_name, '')));
  if tid is null then raise exception 'ovalia:no-player'; end if;
  if tid = pid then raise exception 'ovalia:self'; end if;
  if p_on then
    insert into public.ovalia_blocks (a, b) values (pid, tid) on conflict do nothing;
    delete from public.ovalia_friends where (a = pid and b = tid) or (a = tid and b = pid);
  else
    delete from public.ovalia_blocks where a = pid and b = tid;
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- déconnecter tous les autres appareils (garde la session de l'appareil qui demande)
create or replace function public.ovalia_sessions_revoke_others(p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); n int;
begin
  delete from public.ovalia_sessions where player = pid and token_hash <> public.ovalia_hash(p_secret);
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'revoked', n);
end $$;

-- nouveau mot de passe : 10 caractères au moins (les anciens restent valables pour se connecter)
create or replace function public.ovalia_pass_ok(p_pass text) returns void
language plpgsql immutable security definer set search_path = '' as $$
begin
  if p_pass is null or char_length(p_pass) < 10 or char_length(p_pass) > 72 then raise exception 'ovalia:pass'; end if;
end $$;

revoke all on function public.ovalia_report(text, text, text, text),
  public.ovalia_block(text, text, boolean), public.ovalia_sessions_revoke_others(text)
  from public;
grant execute on function public.ovalia_report(text, text, text, text),
  public.ovalia_block(text, text, boolean), public.ovalia_sessions_revoke_others(text)
  to anon, authenticated;

-- =====================================================================================================================
-- Ajouts volet D (deuxième passe, 31 décembre 2026) — toujours NON APPLIQUÉ.
-- Le client appelle déjà : ovalia_block (blocage/déblocage), ovalia_sessions_revoke_others
-- (Mon compte → Déconnecter les autres), ovalia_presence_clear (mode invisible).
-- ⚠ À appliquer AVANT ou EN MÊME TEMPS que le client qui génère des codes de salon de
-- 8 caractères : ovalia_ping/ovalia_invite ci-dessous acceptent 6 ou 8 ; les anciennes
-- versions n'acceptent que 6 (présence sans salon, invitations refusées pour les codes de 8).
-- =====================================================================================================================

-- effacer la présence publiée (mode invisible) : statut, salon et horodatage remis à zéro
create or replace function public.ovalia_presence_clear(p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret);
begin
  update public.ovalia_players set st = null, st_room = null, st_at = null where id = pid;
  return jsonb_build_object('ok', true);
end $$;

-- sessions : expiration après 180 jours sans usage (le jeton d'origine de l'étape 1 n'expire pas :
-- il sert aux anciens pilotes sans mot de passe ; le révoquer casserait leur accès sans recours)
create or replace function public.ovalia_who(p_secret text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare h bytea := public.ovalia_hash(p_secret); pid uuid; seen timestamptz;
begin
  select id, seen_at into pid, seen from public.ovalia_players where secret_hash = h;
  if pid is null then
    select s.player, s.seen_at into pid, seen from public.ovalia_sessions s where s.token_hash = h;
    if pid is null then raise exception 'ovalia:unknown'; end if;
    if seen < now() - interval '180 days' then
      delete from public.ovalia_sessions where token_hash = h;
      raise exception 'ovalia:unknown';
    end if;
    if seen < now() - interval '1 hour' then
      update public.ovalia_sessions set seen_at = now() where token_hash = h;
      update public.ovalia_players set seen_at = now() where id = pid;
    end if;
    return pid;
  end if;
  if seen < now() - interval '1 hour' then update public.ovalia_players set seen_at = now() where id = pid; end if;
  return pid;
end $$;

-- blocage effectif côté serveur : ni demande d'ami ni message système (invitation, « temps battu »)
-- d'un joueur bloqué, dans les deux sens pour les demandes d'ami.
create or replace function public.ovalia_block_guard_friends() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.ovalia_blocks where (a = new.a and b = new.b) or (a = new.b and b = new.a)) then
    raise exception 'ovalia:blocked';
  end if;
  return new;
end $$;
create or replace function public.ovalia_block_guard_inbox() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.src is not null and exists (select 1 from public.ovalia_blocks where a = new.player and b = new.src) then
    raise exception 'ovalia:blocked';
  end if;
  return new;
end $$;
drop trigger if exists ovalia_blocks_friends_guard on public.ovalia_friends;
create trigger ovalia_blocks_friends_guard before insert on public.ovalia_friends
  for each row execute function public.ovalia_block_guard_friends();
drop trigger if exists ovalia_blocks_inbox_guard on public.ovalia_inbox;
create trigger ovalia_blocks_inbox_guard before insert on public.ovalia_inbox
  for each row execute function public.ovalia_block_guard_inbox();

-- bloquer retire aussi les invitations/messages non lus déjà reçus du joueur bloqué
create or replace function public.ovalia_block(p_secret text, p_name text, p_on boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); tid uuid;
begin
  select id into tid from public.ovalia_players where lower(name) = lower(trim(coalesce(p_name, '')));
  if tid is null then raise exception 'ovalia:no-player'; end if;
  if tid = pid then raise exception 'ovalia:self'; end if;
  if p_on then
    insert into public.ovalia_blocks (a, b) values (pid, tid) on conflict do nothing;
    delete from public.ovalia_friends where (a = pid and b = tid) or (a = tid and b = pid);
    delete from public.ovalia_inbox where player = pid and src = tid and read_at is null;
  else
    delete from public.ovalia_blocks where a = pid and b = tid;
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- changement de mot de passe / récupération : les autres sessions sont révoquées
-- (définitions reprises de l'étape 2, avec la révocation en plus ; garder en phase si l'étape 2 change)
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
  delete from public.ovalia_sessions where player = pid and token_hash <> public.ovalia_hash(p_secret);
  return jsonb_build_object('ok', true);
end $$;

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
  delete from public.ovalia_sessions where player = r.id and token_hash <> public.ovalia_hash(p_secret);
  return public.ovalia_card(r.id) || jsonb_build_object('rescue', code);
end $$;

-- sauvegarde en ligne : garder la version précédente (une seule) avant chaque remplacement réussi,
-- récupérable par son propriétaire. Pas d'historique complet, pas de fusion : un filet, pas une archive.
create table if not exists public.ovalia_saves_prev (
  player uuid primary key references public.ovalia_players (id) on delete cascade,
  data text not null check (char_length(data) <= 1500000),
  rev int not null,
  label text check (label is null or char_length(label) <= 120),
  updated_at timestamptz not null
);
alter table public.ovalia_saves_prev enable row level security;
revoke all on table public.ovalia_saves_prev from anon, authenticated, public;

create or replace function public.ovalia_save_put(p_secret text, p_data text, p_rev int, p_label text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); o record; lab text := left(coalesce(p_label, ''), 120);
begin
  perform public.ovalia_hit('s:' || pid, 30, 3600);
  perform public.ovalia_hit('s', 3000, 3600);
  if p_data is null or char_length(p_data) < 10 or char_length(p_data) > 1500000 then raise exception 'ovalia:size'; end if;
  select rev, updated_at, label, data into o from public.ovalia_saves where player = pid;
  if o.rev is null then
    if pg_total_relation_size('public.ovalia_saves') > 120 * 1024 * 1024 then raise exception 'ovalia:full'; end if;
    insert into public.ovalia_saves (player, data, rev, label, updated_at) values (pid, p_data, 1, lab, now());
    return jsonb_build_object('rev', 1, 'at', now());
  end if;
  if p_rev is distinct from o.rev and p_rev is distinct from -1 then
    return jsonb_build_object('conflict', true, 'rev', o.rev, 'at', o.updated_at, 'label', o.label);
  end if;
  insert into public.ovalia_saves_prev (player, data, rev, label, updated_at)
  values (pid, o.data, o.rev, o.label, o.updated_at)
  on conflict (player) do update set data = excluded.data, rev = excluded.rev, label = excluded.label, updated_at = excluded.updated_at;
  update public.ovalia_saves set data = p_data, rev = o.rev + 1, label = lab, updated_at = now() where player = pid;
  return jsonb_build_object('rev', o.rev + 1, 'at', now());
end $$;

create or replace function public.ovalia_save_prev_get(p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); o record;
begin
  perform public.ovalia_hit('sg:' || pid, 60, 3600);
  select data, rev, updated_at, label into o from public.ovalia_saves_prev where player = pid;
  if o.rev is null then return null; end if;
  return jsonb_build_object('data', o.data, 'rev', o.rev, 'at', o.updated_at, 'label', o.label);
end $$;

-- codes de salon de 8 caractères (les anciens de 6 restent acceptés) : présence et invitations
create or replace function public.ovalia_ping(p_secret text, p_st text default 'menu', p_room text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret); s text := case when p_st in ('menu', 'solo', 'race', 'room') then p_st else 'menu' end;
  rm text := case when p_room ~ '^[A-HJ-NP-Z2-9]{6}([A-HJ-NP-Z2-9]{2})?$' then p_room end; inv jsonb;
begin
  perform public.ovalia_hit('pg:' || pid, 12, 60);
  update public.ovalia_players set st = s, st_room = rm, st_at = now(), seen_at = now() where id = pid;
  select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'n', p.name, 'p', p.id, 'd', i.data, 'at', i.created_at) order by i.created_at desc), '[]'::jsonb) into inv
  from public.ovalia_inbox i join public.ovalia_players p on p.id = i.src
  where i.player = pid and i.kind = 'inv' and i.read_at is null and i.created_at > now() - interval '15 minutes'
    and not exists (select 1 from public.ovalia_blocks b where b.a = pid and b.b = i.src);
  return jsonb_build_object(
    'unread', (select count(*) from public.ovalia_inbox where player = pid and read_at is null),
    'req', (select count(*) from public.ovalia_friends where b = pid and not ok),
    'on', (select count(*) from public.ovalia_friends f join public.ovalia_players p on p.id = case when f.a = pid then f.b else f.a end
           where f.ok and (f.a = pid or f.b = pid) and p.st_at > now() - interval '150 seconds'),
    'inv', inv);
end $$;

create or replace function public.ovalia_invite(p_secret text, p_to uuid, p_code text, p_k text default null, p_t text default null) returns boolean
language plpgsql security definer set search_path = '' as $$
declare pid uuid := public.ovalia_who(p_secret);
begin
  perform public.ovalia_hit('iv:' || pid, 40, 600);
  if p_code is null or p_code !~ '^[A-HJ-NP-Z2-9]{6}([A-HJ-NP-Z2-9]{2})?$' then raise exception 'ovalia:room'; end if;
  if not public.ovalia_friend_of(pid, p_to) then raise exception 'ovalia:not-friend'; end if;
  if exists (select 1 from public.ovalia_blocks where a = p_to and b = pid) then raise exception 'ovalia:blocked'; end if;
  delete from public.ovalia_inbox where player = p_to and src = pid and kind = 'inv' and read_at is null;
  perform public.ovalia_mail(p_to, pid, 'inv', jsonb_build_object('c', p_code,
    'k', case when p_k ~ '^[a-z0-9_]{1,24}$' then p_k end, 't', case when p_t ~ '^[a-z0-9_]{1,24}$' then p_t end));
  return true;
end $$;

revoke all on function public.ovalia_presence_clear(text), public.ovalia_save_prev_get(text),
  public.ovalia_block_guard_friends(), public.ovalia_block_guard_inbox()
  from public;
grant execute on function public.ovalia_presence_clear(text), public.ovalia_save_prev_get(text)
  to anon, authenticated;
