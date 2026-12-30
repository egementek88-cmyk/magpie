-- Magpie database. Paste into the Supabase SQL editor and run once. Running it again is safe.
-- The app never touches tables directly: row level security is on with no policies, and every action is a checked function.

create table if not exists config (key text primary key, value text not null);
insert into config values ('invite_code', upper(substr(md5(random()::text), 1, 6))), ('timezone', 'Europe/Istanbul'), ('pack_version', '0') on conflict do nothing;

create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(name) between 2 and 18), avatar jsonb not null default '{}', admin boolean not null default false, created_at timestamptz not null default now());
create unique index if not exists profiles_name on profiles (lower(name));

create table if not exists questions (
  id text primary key, cat text not null, d int not null check (d between 1 and 3), kind text not null, data jsonb not null,
  origin text not null default 'app' check (origin in ('pack', 'app')), status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  author uuid references profiles on delete set null, note text, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists questions_live on questions (status, cat);

create table if not exists progress (
  user_id uuid references profiles on delete cascade, qid text references questions on delete cascade,
  box int not null, due timestamptz not null, seen int not null, first real not null, last real not null, primary key (user_id, qid));
create table if not exists attempts (
  cid uuid primary key, user_id uuid not null references profiles on delete cascade, qid text not null references questions on delete cascade,
  s real not null, ok boolean not null, mode text not null, first boolean not null, points int not null, at timestamptz not null);
create index if not exists attempts_user on attempts (user_id, at);

create table if not exists daily (day date primary key, ids text[] not null);
create table if not exists daily_results (day date references daily on delete cascade, user_id uuid references profiles on delete cascade, score int not null, marks jsonb not null, at timestamptz not null default now(), primary key (day, user_id));

create table if not exists lobbies (
  code text primary key, host uuid not null references profiles on delete cascade, settings jsonb not null, ids text[] not null default '{}',
  phase text not null default 'waiting', idx int not null default 0, phase_at timestamptz not null default now(), created_at timestamptz not null default now());
create table if not exists lobby_players (
  code text references lobbies on delete cascade, user_id uuid references profiles on delete cascade, points int not null default 0,
  last real, last_points int not null default 0, joined_at timestamptz not null default now(), seen_at timestamptz not null default now(), gone boolean not null default false, primary key (code, user_id));
create table if not exists lobby_answers (
  code text references lobbies on delete cascade, idx int, user_id uuid references profiles on delete cascade, s real not null, points int not null, primary key (code, idx, user_id));

create table if not exists reports (id bigint generated always as identity primary key, qid text not null references questions on delete cascade, reporter uuid references profiles on delete cascade, note text not null, open boolean not null default true, at timestamptz not null default now());

do $$ declare t text; begin foreach t in array array['config','profiles','questions','progress','attempts','daily','daily_results','lobbies','lobby_players','lobby_answers','reports'] loop execute format('alter table %I enable row level security', t); end loop; end $$;

-- ---------- helpers ----------
create or replace function me() returns uuid language plpgsql stable security definer set search_path = public as $$
begin if not exists (select 1 from profiles where id = auth.uid()) then raise exception 'NO_PROFILE'; end if; return auth.uid(); end $$;
create or replace function admin_only() returns uuid language plpgsql stable security definer set search_path = public as $$
begin if not exists (select 1 from profiles where id = auth.uid() and admin) then raise exception 'ADMIN_ONLY'; end if; return auth.uid(); end $$;
create or replace function local_day() returns date language sql stable security definer set search_path = public as $$ select (now() at time zone (select value from config where key = 'timezone'))::date $$;
create or replace function gap(box int) returns interval language sql immutable as $$ select make_interval(days => (array[1, 3, 10, 30, 90])[box + 1]) $$;
create or replace function live(q questions) returns boolean language sql stable as $$ select q.status = 'approved' and coalesce(q.data->>'x', '9999') >= to_char(now(), 'YYYY-MM-DD') $$;

-- A random rank in which plain multiple choice comes up less often than maps, pictures and puzzles.
create or replace function draw(q questions) returns double precision language sql volatile as $$ select -ln(1 - random()) / case when q.kind = 'quick' and q.data->>'t' = 'mc' then 0.3 else 1 end $$;

-- ---------- accounts ----------
create or replace function create_profile(p_name text, p_avatar jsonb, p_invite text) returns jsonb language plpgsql security definer set search_path = public as $$
declare is_first boolean; begin
  if auth.uid() is null then raise exception 'SIGNED_OUT'; end if;
  perform pg_advisory_xact_lock(42);
  is_first := not exists (select 1 from profiles);
  if not is_first and upper(trim(coalesce(p_invite, ''))) <> (select value from config where key = 'invite_code') then raise exception 'BAD_INVITE'; end if;
  if exists (select 1 from profiles where lower(name) = lower(trim(p_name)) and id <> auth.uid()) then raise exception 'NAME_TAKEN'; end if;
  insert into profiles (id, name, avatar, admin) values (auth.uid(), trim(p_name), p_avatar, is_first) on conflict (id) do nothing;
  return my_state();
end $$;
create or replace function update_profile(p_name text, p_avatar jsonb) returns void language plpgsql security definer set search_path = public as $$
begin if exists (select 1 from profiles where lower(name) = lower(trim(p_name)) and id <> me()) then raise exception 'NAME_TAKEN'; end if; update profiles set name = trim(p_name), avatar = p_avatar where id = me(); end $$;
create or replace function my_state() returns jsonb language sql stable security definer set search_path = public as $$
  select case when p.id is null then null else jsonb_build_object('profile', jsonb_build_object('id', p.id, 'name', p.name, 'avatar', p.avatar, 'admin', p.admin),
    'invite', (select value from config where key = 'invite_code'), 'pack', (select value::bigint from config where key = 'pack_version'),
    'progress', coalesce((select jsonb_object_agg(qid, jsonb_build_array(box, (extract(epoch from due) * 1000)::bigint, seen, round(first::numeric, 3), round(last::numeric, 3))) from progress where user_id = p.id), '{}')) end
  from (select 1) x left join profiles p on p.id = auth.uid() $$;
create or replace function new_invite() returns text language plpgsql security definer set search_path = public as $$
declare v text := upper(substr(md5(random()::text), 1, 6)); begin perform admin_only(); update config set value = v where key = 'invite_code'; return v; end $$;

-- ---------- playing ----------
create or replace function submit_attempts(p_items jsonb) returns int language plpgsql security definer set search_path = public as $$
declare u uuid := me(); i jsonb; q questions; p progress; v_s real; v_ok boolean; v_at timestamptz; pts int; total int := 0; b int; begin
  perform pg_advisory_xact_lock(hashtext(u::text));
  for i in select * from jsonb_array_elements(p_items) loop
    if exists (select 1 from attempts where cid = (i->>'cid')::uuid) then continue; end if;
    select * into q from questions where id = i->>'qid'; if not found then continue; end if;
    v_s := least(1, greatest(0, (i->>'s')::real)); v_ok := (i->>'right')::boolean and v_s > 0; v_at := least(now(), to_timestamp((i->>'at')::double precision / 1000));
    select * into p from progress where user_id = u and qid = q.id;
    if p.qid is null then
      pts := round(10 * q.d * v_s); b := case when v_ok then 3 else 0 end;
      insert into progress values (u, q.id, b, v_at + gap(b), 1, v_s, v_s);
    else
      pts := case when v_ok and p.box = 0 and v_at >= p.due then 3 * q.d else 0 end;
      b := case when not v_ok then 0 when v_at >= p.due then least(4, p.box + 1) else p.box end;
      update progress set box = b, due = case when v_ok and v_at < p.due then p.due else v_at + gap(b) end, seen = p.seen + 1, last = v_s where user_id = u and qid = q.id;
    end if;
    if q.author = u then pts := 0; end if;
    insert into attempts values ((i->>'cid')::uuid, u, q.id, v_s, v_ok, coalesce(i->>'mode', 'practice'), p.qid is null, pts, v_at);
    total := total + pts;
  end loop;
  return total;
end $$;

create or replace function leaderboard() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tz text := (select value from config where key = 'timezone'); wk timestamptz; begin
  perform me(); wk := date_trunc('week', now() at time zone tz) at time zone tz;
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'avatar', p.avatar,
      'week', coalesce(a.week, 0), 'total', coalesce(a.total, 0), 'rating', round(1000 * (coalesce(g.sum, 0) + 9) / (coalesce(g.w, 0) + 30)), 'answered', coalesce(g.n, 0), 'mastered', coalesce(g.m, 0),
      'streak', coalesce(s.n, 0), 'daily', (select jsonb_build_object('score', score, 'marks', marks) from daily_results where user_id = p.id and day = local_day()), 'cats', coalesce(g.cats, '{}')))
    from profiles p
    left join lateral (select sum(points) total, sum(points) filter (where at >= wk) week from attempts where user_id = p.id) a on true
    left join lateral (select sum(n) n, sum(m) m, sum(sm) sum, sum(w) w, jsonb_object_agg(cat, jsonb_build_object('n', n, 'sum', round((sm / nullif(w, 0))::numeric, 3), 'credit', cr)) cats from
      (select q.cat, count(*) n, count(*) filter (where r.box >= 3) m, sum(q.d * r.first) sm, sum(q.d) w, sum((array[0, .25, .5, 1, 1])[r.box + 1]) cr from progress r join questions q on q.id = r.qid where r.user_id = p.id and (q.author is null or q.author <> p.id) group by q.cat) c) g on true
    left join lateral (select count(*) n from (select d, row_number() over (order by d desc) rn from (select distinct (at at time zone tz)::date d from attempts where user_id = p.id) z) y
      where d + rn::int = (select max((at at time zone tz)::date) from attempts where user_id = p.id) + 1 and (select max((at at time zone tz)::date) from attempts where user_id = p.id) >= local_day() - 1) s on true), '[]');
end $$;

-- ---------- daily challenge: the same ten questions for everyone ----------
create or replace function daily_get() returns jsonb language plpgsql security definer set search_path = public as $$
declare v_day date := local_day(); u uuid := me(); begin
  if not exists (select 1 from daily where day = v_day) then
    insert into daily select v_day, array_agg(id) from (select id from (select q.id, q.cat, row_number() over (partition by q.cat order by exists (select 1 from daily x where q.id = any (x.ids)), draw(q)) rn from questions q where live(q) and coalesce(q.data->>'v', '') not like '%photo:%') z order by rn, random() limit 10) y having count(*) = 10 on conflict do nothing;
  end if;
  return (select jsonb_build_object('day', d.day, 'ids', d.ids, 'mine', (select jsonb_build_object('score', score, 'marks', marks) from daily_results r where r.day = d.day and r.user_id = u)) from daily d where d.day = v_day);
end $$;
create or replace function daily_submit(p_day date, p_marks jsonb) returns void language plpgsql security definer set search_path = public as $$
begin
  if jsonb_array_length(p_marks) <> 10 or p_day < local_day() - 1 then raise exception 'BAD_DAILY'; end if;
  insert into daily_results (day, user_id, score, marks) select p_day, me(), round(sum(least(1, greatest(0, v::real))) * 100), p_marks from jsonb_array_elements_text(p_marks) v on conflict do nothing;
end $$;

-- ---------- question pool ----------
create or replace function q_kind(j jsonb) returns text language sql immutable as $$
  select case when j->>'t' in ('pin', 'country') or v ~ '^(hl|route)' then 'map' when v like 'audio%' then 'sound' when v <> '' or j->>'t' = 'tap' or j->'o'->>0 like 'flag:%' then 'pictures' when j->>'t' in ('mc', 'odd', 'tf') then 'quick' else 'puzzles' end
  from (select replace(coalesce(j->>'v', ''), 'reveal:', '') v) x $$;
create or replace function pool_since(p_at timestamptz) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin perform me(); return jsonb_build_object('at', now(), 'rows', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'status', q.status, 'data', q.data || jsonb_build_object('by', q.author, 'byName', p.name))) from questions q left join profiles p on p.id = q.author where q.updated_at > p_at - interval '1 minute' and ((q.origin = 'app' and q.status <> 'pending') or (q.origin = 'pack' and (q.status = 'rejected' or q.updated_at > q.created_at)))), '[]')); end $$;
create or replace function pool_import(p_items jsonb) returns int language plpgsql security definer set search_path = public as $$
begin perform admin_only();
  insert into questions (id, cat, d, kind, data, origin, status) select j->>'id', j->>'c', (j->>'d')::int, q_kind(j), j, 'pack', 'approved' from jsonb_array_elements(p_items) j
    on conflict (id) do update set data = excluded.data, cat = excluded.cat, d = excluded.d, kind = excluded.kind,
      status = case when questions.note = 'No longer in the pack' then 'approved' else questions.status end, note = nullif(questions.note, 'No longer in the pack'),
      updated_at = case when questions.note = 'No longer in the pack' then now() else questions.updated_at end -- a question can come back from the reserve
      where questions.origin = 'pack' and (questions.data <> excluded.data or questions.note = 'No longer in the pack');
  return jsonb_array_length(p_items); end $$;
create or replace function pool_imported(p_ids text[], p_version bigint) returns void language plpgsql security definer set search_path = public as $$
begin perform admin_only(); update questions set status = 'rejected', note = 'No longer in the pack', updated_at = now() where origin = 'pack' and status = 'approved' and not (id = any (p_ids)); update config set value = p_version::text where key = 'pack_version'; end $$;
create or replace function question_create(p_data jsonb) returns text language plpgsql security definer set search_path = public as $$
declare u uuid := me(); v_id text := 'u' || substr(md5(random()::text || clock_timestamp()::text), 1, 11); v_admin boolean := (select admin from profiles where id = auth.uid()); begin
  if length(p_data::text) > 200000 or coalesce(p_data->>'q', '') = '' or coalesce(p_data->>'ex', '') = '' then raise exception 'BAD_QUESTION'; end if;
  insert into questions (id, cat, d, kind, data, author, status) values (v_id, p_data->>'c', (p_data->>'d')::int, q_kind(p_data), (p_data || jsonb_build_object('id', v_id)) - 'by' - 'byName', u, case when v_admin then 'approved' else 'pending' end);
  return case when v_admin then 'approved' else 'pending' end; end $$;
create or replace function questions_mine() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'status', status, 'data', data, 'note', note, 'by', author) order by created_at desc) from questions where author = me()), '[]'); end $$;
create or replace function questions_queue() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin perform admin_only(); return jsonb_build_object('pending', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'status', q.status, 'data', q.data, 'by', q.author, 'byName', p.name) order by q.created_at) from questions q left join profiles p on p.id = q.author where q.status = 'pending'), '[]'),
  'reports', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'qid', r.qid, 'note', r.note, 'byName', p.name, 'at', r.at) order by r.at) from reports r join profiles p on p.id = r.reporter where r.open), '[]')); end $$;
create or replace function question_moderate(p_id text, p_status text, p_note text) returns void language plpgsql security definer set search_path = public as $$
begin perform admin_only(); update questions set status = p_status, note = p_note, updated_at = now() where id = p_id; update reports set open = false where qid = p_id and p_status = 'rejected'; end $$;
create or replace function report_question(p_qid text, p_note text) returns void language sql security definer set search_path = public as $$ insert into reports (qid, reporter, note) values (p_qid, me(), left(p_note, 400)) $$;
create or replace function report_close(p_id bigint) returns void language plpgsql security definer set search_path = public as $$ begin perform admin_only(); update reports set open = false where id = p_id; end $$;
create or replace function pool_authors() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin perform me(); return coalesce((select jsonb_agg(jsonb_build_object('name', p.name, 'n', c.n) order by c.n desc) from (select author, count(*) n from questions where status = 'approved' and author is not null group by author) c join profiles p on p.id = c.author), '[]'); end $$;

-- ---------- lobbies: the clock lives in the database, phones ask for the state every second ----------
create or replace function lobby_view(p_code text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('code', l.code, 'host', l.host, 'settings', l.settings, 'phase', l.phase, 'index', l.idx, 'total', cardinality(l.ids), 'qid', case when l.phase in ('question', 'reveal') then l.ids[l.idx + 1] end,
    'left', greatest(0, round(1000 * (case l.phase when 'question' then (l.settings->>'seconds')::numeric when 'reveal' then 8 else 0 end - extract(epoch from clock_timestamp() - l.phase_at)))),
    'players', (select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'avatar', p.avatar, 'points', y.points, 'answered', exists (select 1 from lobby_answers a where a.code = l.code and a.idx = l.idx and a.user_id = y.user_id),
      'last', case when l.phase in ('reveal', 'done') then y.last end, 'lastPoints', case when l.phase in ('reveal', 'done') then y.last_points else 0 end, 'gone', y.gone or y.seen_at < clock_timestamp() - interval '15 seconds') order by y.joined_at) from lobby_players y join profiles p on p.id = y.user_id where y.code = l.code and not y.gone))
  from lobbies l where l.code = p_code $$;
create or replace function lobby_create(p_settings jsonb) returns text language plpgsql security definer set search_path = public as $$
declare u uuid := me(); v text; begin
  delete from lobbies where created_at < now() - interval '1 day';
  loop v := (select string_agg(substr('ACDEFGHJKMNPRTUVWXY', 1 + floor(random() * 19)::int, 1), '') from generate_series(1, 4)); exit when not exists (select 1 from lobbies where code = v); end loop;
  insert into lobbies (code, host, settings) values (v, u, jsonb_build_object('cats', coalesce(p_settings->'cats', '[]'), 'kinds', coalesce(p_settings->'kinds', '[]'), 'count', least(30, greatest(3, (p_settings->>'count')::int)), 'seconds', least(60, greatest(8, (p_settings->>'seconds')::int))));
  insert into lobby_players (code, user_id) values (v, u); return v; end $$;
create or replace function lobby_join(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := me(); c text := upper(trim(p_code)); begin
  if not exists (select 1 from lobbies where code = c) then raise exception 'NO_LOBBY'; end if;
  if (select count(*) from lobby_players where code = c and not gone and user_id <> u) >= 20 then raise exception 'LOBBY_FULL'; end if;
  insert into lobby_players (code, user_id) values (c, u) on conflict (code, user_id) do update set gone = false, seen_at = clock_timestamp(); return lobby_view(c); end $$;
create or replace function lobby_settings(p_code text, p_settings jsonb) returns void language sql security definer set search_path = public as $$
  update lobbies set settings = jsonb_build_object('cats', coalesce(p_settings->'cats', '[]'), 'kinds', coalesce(p_settings->'kinds', '[]'), 'count', least(30, greatest(3, (p_settings->>'count')::int)), 'seconds', least(60, greatest(8, (p_settings->>'seconds')::int))) where code = p_code and host = me() and phase = 'waiting' $$;
create or replace function lobby_start(p_code text) returns void language plpgsql security definer set search_path = public as $$
declare l lobbies; v_ids text[]; begin
  select * into l from lobbies where code = p_code and host = me() and phase = 'waiting' for update; if not found then raise exception 'NOT_HOST'; end if;
  select array_agg(id order by random()) into v_ids from (select id from (select q.id, q.cat, row_number() over (partition by q.cat, q.data->>'s' order by draw(q)) r1, draw(q) r2 from questions q where live(q)
      and (jsonb_array_length(l.settings->'cats') = 0 or l.settings->'cats' ? q.cat) and (jsonb_array_length(l.settings->'kinds') = 0 or l.settings->'kinds' ? q.kind)
      and (q.author is null or not exists (select 1 from lobby_players y where y.code = l.code and y.user_id = q.author and not y.gone))) z order by row_number() over (partition by cat order by r1, r2), r2 limit (l.settings->>'count')::int) y;
  if coalesce(cardinality(v_ids), 0) = 0 then raise exception 'NO_QUESTIONS'; end if;
  delete from lobby_answers where code = p_code; update lobby_players set points = 0, last = null, last_points = 0 where code = p_code;
  update lobbies set ids = v_ids, idx = 0, phase = 'question', phase_at = clock_timestamp() + interval '1 second' where code = p_code; end $$;
create or replace function lobby_answer(p_code text, p_idx int, p_s real) returns void language plpgsql security definer set search_path = public as $$
declare u uuid := me(); l lobbies; t numeric; v real := least(1, greatest(0, p_s)); pts int; sec numeric; begin
  select * into l from lobbies where code = p_code for update; sec := (l.settings->>'seconds')::numeric; t := extract(epoch from clock_timestamp() - l.phase_at);
  if l.phase <> 'question' or l.idx <> p_idx or t > sec + 1.5 or not exists (select 1 from lobby_players where code = p_code and user_id = u) then return; end if;
  pts := round(v * (700 + 300 * greatest(0, least(1, 1 - t / sec))));
  insert into lobby_answers values (p_code, p_idx, u, v, pts) on conflict do nothing;
  if found then update lobby_players set points = points + pts, last = v, last_points = pts, seen_at = clock_timestamp() where code = p_code and user_id = u; end if; end $$;
create or replace function lobby_state(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := me(); l lobbies; t numeric; waiting int; begin
  select * into l from lobbies where code = p_code for update; if not found then raise exception 'NO_LOBBY'; end if;
  update lobby_players set seen_at = clock_timestamp(), gone = false where code = p_code and user_id = u; if not found then raise exception 'NO_LOBBY'; end if;
  t := extract(epoch from clock_timestamp() - l.phase_at);
  if l.phase = 'question' then
    select count(*) into waiting from lobby_players y where y.code = p_code and not y.gone and y.seen_at > clock_timestamp() - interval '8 seconds' and not exists (select 1 from lobby_answers a where a.code = p_code and a.idx = l.idx and a.user_id = y.user_id);
    if waiting = 0 or t > (l.settings->>'seconds')::numeric + 1 then
      update lobby_players y set last = null, last_points = 0 where y.code = p_code and not exists (select 1 from lobby_answers a where a.code = p_code and a.idx = l.idx and a.user_id = y.user_id);
      update lobbies set phase = 'reveal', phase_at = clock_timestamp() where code = p_code; end if;
  elsif l.phase = 'reveal' and t > 8 then
    if l.idx + 1 >= cardinality(l.ids) then update lobbies set phase = 'done', phase_at = clock_timestamp() where code = p_code;
    else update lobbies set phase = 'question', idx = l.idx + 1, phase_at = clock_timestamp() where code = p_code; end if;
  end if;
  return lobby_view(p_code); end $$;
create or replace function lobby_leave(p_code text) returns void language plpgsql security definer set search_path = public as $$
begin update lobby_players set gone = true where code = p_code and user_id = me();
  update lobbies l set host = (select user_id from lobby_players where code = p_code and not gone order by joined_at limit 1) where code = p_code and host = me() and exists (select 1 from lobby_players where code = p_code and not gone);
  delete from lobbies l where code = p_code and not exists (select 1 from lobby_players where code = p_code and not gone); end $$;
create or replace function lobby_again(p_code text) returns void language sql security definer set search_path = public as $$ update lobbies set phase = 'waiting', idx = 0, ids = '{}' where code = p_code and host = me() and phase = 'done' $$;

-- Only signed-in people may call the functions the app uses.
do $$ declare f record; begin
  for f in select p.oid::regprocedure sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = any (array['me','admin_only','local_day','gap','live','draw','q_kind','lobby_view','create_profile','update_profile','my_state','new_invite','submit_attempts','leaderboard','daily_get','daily_submit','pool_since','pool_import','pool_imported','question_create','questions_mine','questions_queue','question_moderate','report_question','report_close','pool_authors','lobby_create','lobby_join','lobby_settings','lobby_start','lobby_answer','lobby_state','lobby_leave','lobby_again']) loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname not in ('me','admin_only','local_day','gap','live','draw','q_kind','lobby_view') then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop; end $$;
