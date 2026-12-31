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
