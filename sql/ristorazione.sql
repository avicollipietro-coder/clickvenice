-- San Marco Ristorazione (ClickBusiness): profili con ruolo, clienti, voci e quantità giorno per giorno.
-- Tabelle chiuse: si leggono e si scrivono solo con le funzioni smr_*, che controllano il ruolo.
create table if not exists public.smr_profili (
  clickname text primary key check (clickname = lower(clickname)),
  ruolo text not null check (ruolo ~ '^[a-z]{3,20}$'), attivo boolean not null default true, created_at timestamptz not null default now());
create table if not exists public.smr_clienti (
  id bigint generated always as identity primary key, nome text not null check (char_length(nome) between 1 and 80),
  attivo boolean not null default true, created_at timestamptz not null default now());
create unique index if not exists smr_clienti_nome on public.smr_clienti (lower(nome));
create table if not exists public.smr_voci (
  id bigint generated always as identity primary key, nome text not null check (char_length(nome) between 1 and 40),
  attivo boolean not null default true, created_at timestamptz not null default now());
create unique index if not exists smr_voci_nome on public.smr_voci (lower(nome));
create table if not exists public.smr_quantita (
  giorno date not null, cliente bigint not null references public.smr_clienti(id), voce bigint not null references public.smr_voci(id),
  q numeric(9,2) not null check (q >= 0), da text not null, at timestamptz not null default now(), primary key (giorno, cliente, voce));
create index if not exists smr_quantita_cliente on public.smr_quantita (cliente);
create index if not exists smr_quantita_voce on public.smr_quantita (voce);
create table if not exists public.smr_note (
  giorno date not null, cliente bigint not null references public.smr_clienti(id), nota text not null check (char_length(nota) <= 300),
  da text not null, at timestamptz not null default now(), primary key (giorno, cliente));
create index if not exists smr_note_cliente on public.smr_note (cliente);

alter table public.smr_profili enable row level security;
alter table public.smr_clienti enable row level security;
alter table public.smr_voci enable row level security;
alter table public.smr_quantita enable row level security;
alter table public.smr_note enable row level security;
revoke all on public.smr_profili, public.smr_clienti, public.smr_voci, public.smr_quantita, public.smr_note from anon, authenticated;

-- persone (11.7): nome vero, titolo e account legato per id (così chi si registra dopo con lo stesso nome utente non eredita l'accesso)
alter table public.smr_profili add column if not exists nome text check (char_length(nome) <= 60), add column if not exists titolo text check (char_length(titolo) <= 60), add column if not exists profilo bigint;
alter table public.smr_clienti add column if not exists giro text check (char_length(giro) <= 80), add column if not exists referente text check (char_length(referente) <= 60), add column if not exists tel text check (tel ~ '^\+?[0-9 ]{5,20}$');
create table if not exists public.smr_inviti (
  id bigint generated always as identity primary key, nome text not null check (char_length(nome) between 1 and 60), ruolo text not null check (ruolo ~ '^[a-z]{3,20}$'),
  codice text unique, scade timestamptz, da text not null, at timestamptz not null default now());   -- codice = sha256
create table if not exists public.smr_giri_dati (
  id int primary key default 1 check (id = 1), d jsonb not null check (d->>'tipo' = 'giri-clickbusiness'), at timestamptz not null default now());   -- programma dei giri: i dati NON stanno nel repo, che è pubblico
create table if not exists public.smr_turni (
  id uuid primary key, chi text not null, g date not null, d jsonb not null, chiuso boolean not null default false, tolto boolean not null default false, n bigint not null, at timestamptz not null default now());
create index if not exists smr_turni_g on public.smr_turni (g);
create table if not exists public.smr_ddt (
  turno uuid not null references public.smr_turni(id) on delete cascade, tappa text not null check (char_length(tappa) <= 100), cliente text not null check (char_length(cliente) <= 80),
  foto text not null check (char_length(foto) <= 600000), at timestamptz not null default now(), primary key (turno, tappa, cliente));
create table if not exists public.smr_polybox_conta (cliente text primary key check (char_length(cliente) between 1 and 80), n int not null check (n between 0 and 9999), da text not null, at timestamptz not null default now());
alter table public.smr_inviti enable row level security;
alter table public.smr_giri_dati enable row level security;
alter table public.smr_turni enable row level security;
alter table public.smr_ddt enable row level security;
alter table public.smr_polybox_conta enable row level security;
revoke all on public.smr_inviti, public.smr_giri_dati, public.smr_turni, public.smr_ddt, public.smr_polybox_conta from anon, authenticated;

-- sedi (11.93): l'azienda è divisa in sedi; i nomi stanno solo nel database. Chi ha `sede` vede solo la sua, null = tutte (gli amministratori sempre tutte)
create table if not exists public.smr_sedi (
  id bigint generated always as identity primary key, nome text not null check (char_length(nome) between 1 and 60), attivo boolean not null default true, at timestamptz not null default now());
create unique index if not exists smr_sedi_nome on public.smr_sedi (lower(nome));
alter table public.smr_sedi enable row level security;
revoke all on public.smr_sedi from anon, authenticated;
alter table public.smr_profili add column if not exists sede bigint references public.smr_sedi(id);
alter table public.smr_inviti add column if not exists sede bigint references public.smr_sedi(id);
alter table public.smr_clienti add column if not exists sede bigint references public.smr_sedi(id);
alter table public.smr_turni add column if not exists sede bigint references public.smr_sedi(id);
create index if not exists smr_profili_sede on public.smr_profili (sede);
create index if not exists smr_inviti_sede on public.smr_inviti (sede);
create index if not exists smr_clienti_sede on public.smr_clienti (sede);
create index if not exists smr_turni_sede on public.smr_turni (sede);

insert into public.smr_profili (clickname, ruolo) values ('tropss', 'admin') on conflict do nothing;
insert into public.smr_voci (nome) select 'Pasti' where not exists (select 1 from public.smr_voci);

-- funzioni: copia di quelle in uso nel database (29/12/2026)
-- cosa può fare ogni tipo di account: una funzione nuova o un tipo nuovo si aggiungono qui, in smr_ruoli e in ristorazione.js
CREATE OR REPLACE FUNCTION public.smr_funzioni(p_ruolo text)
 RETURNS text[]
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select case p_ruolo
    when 'admin' then array['giro','giri','programma','quantita','polybox','clienti','elenchi','persone','sedi']
    when 'segreteria' then array['giri','quantita','polybox','clienti','elenchi']
    when 'logistica' then array['giri','giro','programma','polybox','clienti','vedi']
    when 'trasportatore' then array['giro']
    when 'cameriere' then array['vedi']
    else array[]::text[] end $function$;
CREATE OR REPLACE FUNCTION public.smr_ruoli()
 RETURNS text[]
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$ select array['admin','segreteria','logistica','trasportatore','cameriere'] $function$;
-- clickname di chi ha la chiave, solo se il suo tipo ha quella funzione; altrimenti null
CREATE OR REPLACE FUNCTION public.smr_chi(p_token uuid, p_funzione text)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select m.clickname from profiles m join smr_profili s on (s.profilo = m.id or (s.profilo is null and s.clickname = lower(m.clickname)))
  where m.owner_token = p_token and m.pass_hash is not null and s.attivo and p_funzione = any(smr_funzioni(s.ruolo)) $function$;
-- sede a cui è limitato chi ha la chiave; null = le vede tutte. Si usa DOPO smr_chi, che controlla se può entrare
CREATE OR REPLACE FUNCTION public.smr_sede(p_token uuid)
 RETURNS bigint
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case when s.ruolo = 'admin' then null else s.sede end from profiles m join smr_profili s on (s.profilo = m.id or (s.profilo is null and s.clickname = lower(m.clickname)))
  where m.owner_token = p_token and m.pass_hash is not null and s.attivo limit 1 $function$;
-- programma dei giri con i soli giri di una sede (null = tutti)
CREATE OR REPLACE FUNCTION public.smr_giri_vis(v jsonb, x bigint)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case when x is null then v else jsonb_set(v, '{giri}', coalesce((select jsonb_object_agg(key, value) from jsonb_each(v->'giri') where value->>'sede' = x::text), '{}')) end $function$;
-- clienti scritti nel programma e sede del giro che ci va (null = in nessun giro con una sede)
CREATE OR REPLACE FUNCTION public.smr_giri_clienti()
 RETURNS TABLE(c text, s bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select distinct x, (g.value->>'sede')::bigint from smr_giri_dati d, jsonb_each(d.d->'luoghi') l, jsonb_array_elements_text(l.value->'clienti') x
    left join lateral (select e.value from smr_giri_dati d2, jsonb_each(d2.d->'giri') e where e.value->'tappe' @> jsonb_build_array(jsonb_build_object('n', l.key))) g on true $function$;
-- polybox consegnati e ritirati, dai turni
CREATE OR REPLACE FUNCTION public.smr_polybox_mov()
 RETURNS TABLE(c text, g date, quando timestamp with time zone, dati numeric, resi numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select k.key, t.g, to_timestamp((coalesce(x->>'fatta', x->>'arr'))::numeric / 1000), case when k.v = 'pb' then (k.value#>>'{}')::numeric else 0 end, case when k.v = 'vc' then (k.value#>>'{}')::numeric else 0 end
  from smr_turni t, jsonb_array_elements(t.d->'T') x,
    lateral (select 'pb' v, e.key, e.value from jsonb_each(case when jsonb_typeof(x->'pb') = 'object' then x->'pb' else '{}' end) e
      union all select 'vc', e.key, e.value from jsonb_each(case when jsonb_typeof(x->'vc') = 'object' then x->'vc' else '{}' end) e) k
  where not t.tolto and jsonb_typeof(k.value) = 'number' and coalesce(x->>'saltata', '') = '' and coalesce(x->>'fatta', x->>'arr') ~ '^[0-9]{10,14}$' $function$;
-- tropss: l'unico che mette e toglie gli amministratori
CREATE OR REPLACE FUNCTION public.smr_capo(p_token uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(lower(smr_chi(p_token, 'persone')) = 'tropss', false) $function$;
CREATE OR REPLACE FUNCTION public.smr_clienti_dai_giri(p_token uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare k int; io bigint := smr_sede(p_token);
begin
  if smr_chi(p_token, 'clienti') is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  insert into smr_clienti (nome, giro, sede) select x.c, x.c, coalesce(io, min(x.s)) from smr_giri_clienti() x where (io is null or x.s = io)
    and not exists (select 1 from smr_clienti c where lower(coalesce(c.giro, c.nome)) = lower(x.c)) group by x.c on conflict do nothing;
  get diagnostics k = row_count; return jsonb_build_object('ok', true, 'n', k);
end $function$;
CREATE OR REPLACE FUNCTION public.smr_contatto_set(p_token uuid, p_id bigint, p_referente text, p_tel text, p_giro text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare t text := nullif(btrim(regexp_replace(coalesce(p_tel, ''), '[^0-9+]+', ' ', 'g')), '');
begin
  if smr_chi(p_token, 'clienti') is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  if t is not null and t !~ '^\+?[0-9 ]{5,20}$' then return jsonb_build_object('errore', 'telefono'); end if;
  update smr_clienti set referente = nullif(left(btrim(coalesce(p_referente, '')), 60), ''), tel = t, giro = nullif(left(btrim(coalesce(p_giro, '')), 80), '') where id = p_id and (smr_sede(p_token) is null or sede = smr_sede(p_token));
  if not found then return jsonb_build_object('errore', 'dati'); end if;
  return jsonb_build_object('ok', true);
end $function$;
CREATE OR REPLACE FUNCTION public.smr_ddt_foto(p_token uuid, p_turno uuid, p_tappa text, p_cliente text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare f text;
begin
  select d.foto into f from smr_ddt d join smr_turni t on t.id = d.turno where d.turno = p_turno and d.tappa = p_tappa and d.cliente = p_cliente
    and ((smr_chi(p_token, 'giri') is not null and (smr_sede(p_token) is null or t.sede = smr_sede(p_token))) or t.chi = lower(smr_chi(p_token, 'giro')));
  if f is null then return jsonb_build_object('errore', 'vuoto'); end if;
  return jsonb_build_object('ok', true, 'foto', f);
end $function$;
CREATE OR REPLACE FUNCTION public.smr_ddt_salva(p_token uuid, p_turno uuid, p_tappa text, p_cliente text, p_foto text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare io text := lower(smr_chi(p_token, 'giro'));
begin
  if io is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  if not exists (select 1 from smr_turni where id = p_turno and chi = io) then return jsonb_build_object('errore', 'turno'); end if;
  if p_tappa is null or p_cliente is null or char_length(p_tappa) > 100 or char_length(p_cliente) > 80 or p_foto is null or char_length(p_foto) > 600000 or p_foto !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' then return jsonb_build_object('errore', 'dati'); end if;
  insert into smr_ddt (turno, tappa, cliente, foto) values (p_turno, p_tappa, p_cliente, p_foto) on conflict (turno, tappa, cliente) do update set foto = excluded.foto, at = now();
  return jsonb_build_object('ok', true);
end $function$;
CREATE OR REPLACE FUNCTION public.smr_elenco_set(p_token uuid, p_tipo text, p_id bigint, p_nome text, p_attivo boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n text := btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g')); t text; k bigint; a boolean; io bigint := smr_sede(p_token);
begin
  if smr_chi(p_token, 'elenchi') is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  t := case p_tipo when 'cliente' then 'smr_clienti' when 'voce' then 'smr_voci' end;
  if t is null or n = '' or char_length(n) > (case p_tipo when 'voce' then 40 else 80 end) then return jsonb_build_object('errore', 'dati'); end if;
  execute format('select id, attivo from %I where lower(nome) = lower($1) and id is distinct from $2', t) into k, a using n, p_id;
  if k is not null then
    if p_id is not null or a then return jsonb_build_object('errore', 'doppio'); end if;
    p_id := k;
  end if;
  -- chi è limitato a una sede tocca solo i clienti di quella
  if io is not null and p_tipo = 'cliente' and p_id is not null and not exists (select 1 from smr_clienti where id = p_id and sede = io) then return jsonb_build_object('errore', 'doppio'); end if;
  if p_tipo = 'voce' and p_attivo is false and not exists (select 1 from smr_voci where attivo and id <> p_id) then return jsonb_build_object('errore', 'ultima'); end if;
  if p_id is null then execute format('insert into %I (nome) values ($1) returning id', t) into k using n;
  else execute format('update %I set nome = $1, attivo = $2 where id = $3 returning id', t) into k using n, coalesce(p_attivo, true), p_id; end if;
  if k is null then return jsonb_build_object('errore', 'dati'); end if;
  if io is not null and p_tipo = 'cliente' then update smr_clienti set sede = io where id = k; end if;
  return jsonb_build_object('ok', true, 'id', k);
end $function$;
CREATE OR REPLACE FUNCTION public.smr_giorno(p_token uuid, p_giorno date)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare io bigint := smr_sede(p_token); cl bigint[]; prs jsonb;
begin
  if coalesce(smr_chi(p_token, 'quantita'), smr_chi(p_token, 'vedi')) is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  if p_giorno is null then return jsonb_build_object('errore', 'dati'); end if;
  select array_agg(id) into cl from smr_clienti where io is null or sede = io;
  -- ultimo giorno scritto, sede per sede ('0' = senza sede): serve a «Copia i vuoti»
  select jsonb_object_agg(s, g) into prs from (select coalesce(c.sede, 0) s, max(q.giorno) g from smr_quantita q join smr_clienti c on c.id = q.cliente where q.giorno < p_giorno and c.id = any(cl) group by 1) y;
  return jsonb_build_object('ok', true, 'giorno', p_giorno, 'prec', (select max(value) from jsonb_each_text(prs)), 'precs', coalesce(prs, '{}'),
    'voci', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'n', nome, 'on', attivo) order by id) from smr_voci v
      where attivo or exists (select 1 from smr_quantita q where q.voce = v.id and q.giorno = p_giorno)), '[]'),
    'clienti', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'n', nome, 'on', attivo, 's', sede) order by lower(nome)) from smr_clienti c
      where id = any(cl) and (attivo or exists (select 1 from smr_quantita q where q.cliente = c.id and q.giorno = p_giorno))), '[]'),
    'q', coalesce((select jsonb_agg(jsonb_build_object('c', cliente, 'v', voce, 'q', q, 'da', da, 'at', at)) from smr_quantita where giorno = p_giorno and cliente = any(cl)), '[]'),
    'pq', coalesce((select jsonb_agg(jsonb_build_object('c', q.cliente, 'v', q.voce, 'q', q.q)) from smr_quantita q join smr_clienti c on c.id = q.cliente where c.id = any(cl) and q.giorno = (prs->>(coalesce(c.sede, 0)::text))::date), '[]'),
    'note', coalesce((select jsonb_agg(jsonb_build_object('c', cliente, 't', nota)) from smr_note where giorno = p_giorno and cliente = any(cl)), '[]'));
end $function$;
CREATE OR REPLACE FUNCTION public.smr_giri(p_token uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if coalesce(smr_chi(p_token, 'giro'), smr_chi(p_token, 'giri')) is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  return coalesce((select jsonb_build_object('ok', true, 'd', smr_giri_vis(d, smr_sede(p_token)), 'at', at) from smr_giri_dati where id = 1), jsonb_build_object('errore', 'vuoto'));
end $function$;
CREATE OR REPLACE FUNCTION public.smr_giro_info(p_token uuid, p_giorno date)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare io bigint := smr_sede(p_token); cl bigint[];
begin
  if coalesce(smr_chi(p_token, 'giro'), smr_chi(p_token, 'clienti')) is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  -- i clienti della propria sede e quelli in cui vanno i suoi giri
  select array_agg(id) into cl from smr_clienti c where io is null or sede = io or exists (select 1 from smr_giri_clienti() x where x.s = io and lower(x.c) = lower(coalesce(c.giro, c.nome)));
  return jsonb_build_object('ok', true, 'giorno', p_giorno,
    'voci', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'n', nome) order by id) from smr_voci where attivo), '[]'),
    'clienti', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'n', nome, 'g', coalesce(giro, nome), 'ref', referente, 'tel', tel, 's', sede) order by lower(nome)) from smr_clienti where attivo and id = any(cl)), '[]'),
    'q', coalesce((select jsonb_agg(jsonb_build_object('c', cliente, 'v', voce, 'q', q)) from smr_quantita where giorno = p_giorno and cliente = any(cl)), '[]'),
    'note', coalesce((select jsonb_agg(jsonb_build_object('c', cliente, 't', nota)) from smr_note where giorno = p_giorno and cliente = any(cl)), '[]'),
    'mancano', coalesce((select jsonb_agg(distinct x.c) from smr_giri_clienti() x where (io is null or x.s = io) and not exists (select 1 from smr_clienti c where lower(coalesce(c.giro, c.nome)) = lower(x.c))), '[]'));
end $function$;
CREATE OR REPLACE FUNCTION public.smr_invito_codice(p_token uuid, p_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare r text; c text; b bytea := gen_random_bytes(10);
begin
  if smr_chi(p_token, 'persone') is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  select ruolo into r from smr_inviti where id = p_id for update;
  if r is null then return jsonb_build_object('errore', 'dati'); end if;
  if r = 'admin' and not smr_capo(p_token) then return jsonb_build_object('errore', 'solo_tropss'); end if;
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', get_byte(b, i) % 32 + 1, 1), '' order by i) into c from generate_series(0, 9) i;
  update smr_inviti set codice = encode(sha256(convert_to(c, 'UTF8')), 'hex'), scade = now() + interval '7 days' where id = p_id;
  return jsonb_build_object('ok', true, 'codice', c, 'scade', now() + interval '7 days');
end $function$;
-- chi ha il codice sceglie da sé nome utente e PIN
CREATE OR REPLACE FUNCTION public.smr_invito_usa(p_codice text, p_clickname text, p_password text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v smr_inviti%rowtype; j jsonb; m profiles%rowtype;
begin
  select * into v from smr_inviti where codice = encode(sha256(convert_to(upper(regexp_replace(coalesce(p_codice, ''), '[^A-Za-z0-9]', '', 'g')), 'UTF8')), 'hex') and scade > now() for update;
  if not found then return jsonb_build_object('errore', 'codice'); end if;
  if exists (select 1 from smr_profili where clickname = lower(p_clickname) and attivo) then return jsonb_build_object('errore', 'gia_profilo'); end if;
  if exists (select 1 from profiles where lower(clickname) = lower(p_clickname)) then j := account_login(p_clickname, p_password);
    if j->>'errore' = 'credenziali' then return jsonb_build_object('errore', 'preso'); end if;
  elsif char_length(coalesce(p_password, '')) < 6 then return jsonb_build_object('errore', 'pin_corto');
  else j := account_register(gen_random_uuid(), p_clickname, p_password); end if;
  if j->>'ok' is null then return j; end if;
  select * into m from profiles where owner_token = (j->>'token')::uuid;
  insert into smr_profili (clickname, ruolo, attivo, nome, profilo, sede) values (lower(m.clickname), v.ruolo, true, v.nome, m.id, v.sede)
    on conflict (clickname) do update set ruolo = excluded.ruolo, attivo = true, nome = excluded.nome, profilo = excluded.profilo, sede = excluded.sede, titolo = null;
  delete from smr_inviti where id = v.id;
  return smr_io(m.owner_token) || jsonb_build_object('token', m.owner_token);
end $function$;
CREATE OR REPLACE FUNCTION public.smr_io(p_token uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare c text; r smr_profili%rowtype;
begin
  select m.clickname into c from profiles m where m.owner_token = p_token and m.pass_hash is not null;
  select s.* into r from profiles m join smr_profili s on (s.profilo = m.id or (s.profilo is null and s.clickname = lower(m.clickname))) where m.owner_token = p_token and m.pass_hash is not null and s.attivo;
  if not found then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  return jsonb_build_object('ok', true, 'nome', c, 'ruolo', r.ruolo, 'funzioni', to_jsonb(smr_funzioni(r.ruolo)), 'persona', coalesce(r.nome, c), 'titolo', r.titolo, 'capo', smr_capo(p_token), 'sede', smr_sede(p_token),
    'sedi', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'n', nome) order by id) from smr_sedi where attivo and (smr_sede(p_token) is null or id = smr_sede(p_token))), '[]'));
end $function$;
CREATE OR REPLACE FUNCTION public.smr_login(p_clickname text, p_password text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare j jsonb; io jsonb;
begin
  j := account_login(p_clickname, p_password);
  if j->>'ok' is null then return j; end if;
  io := smr_io((j->>'token')::uuid);
  if io->>'ok' is null then return jsonb_build_object('errore', 'senza_profilo'); end if;
  return io || jsonb_build_object('token', j->>'token');
end $function$;
CREATE OR REPLACE FUNCTION public.smr_persona_set(p_token uuid, p_tipo text, p_id text, p_nome text, p_ruolo text, p_attivo boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare io text := smr_chi(p_token, 'persone'); capo boolean := smr_capo(p_token); vecchio text; n text := btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g'));
begin
  if io is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  if n = '' or char_length(n) > 60 or p_ruolo is null or p_ruolo <> all(smr_ruoli()) or p_tipo not in ('profilo', 'invito') or p_attivo is null then return jsonb_build_object('errore', 'dati'); end if;
  if p_tipo = 'profilo' then select ruolo into vecchio from smr_profili where clickname = p_id and attivo for update;
  elsif p_id is not null then select ruolo into vecchio from smr_inviti where id = p_id::bigint for update; end if;
  if vecchio is null and (p_tipo = 'profilo' or p_id is not null) then return jsonb_build_object('errore', 'dati'); end if;
  if p_tipo = 'profilo' and p_id = 'tropss' and (p_ruolo <> 'admin' or not p_attivo or not capo) then return jsonb_build_object('errore', 'protetto'); end if;
  if not capo and (p_ruolo = 'admin' or vecchio = 'admin') then return jsonb_build_object('errore', 'solo_tropss'); end if;
  if p_tipo = 'profilo' then update smr_profili set nome = n, ruolo = p_ruolo, attivo = p_attivo where clickname = p_id;
  elsif p_id is null then insert into smr_inviti (nome, ruolo, da) values (n, p_ruolo, io) returning id::text into p_id;
  elsif not p_attivo then delete from smr_inviti where id = p_id::bigint;
  else update smr_inviti set nome = n, ruolo = p_ruolo where id = p_id::bigint; end if;
  return jsonb_build_object('ok', true, 'id', p_id);
end $function$;
CREATE OR REPLACE FUNCTION public.smr_persone(p_token uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if smr_chi(p_token, 'persone') is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  return jsonb_build_object('ok', true, 'capo', smr_capo(p_token),
    'persone', coalesce((select jsonb_agg(jsonb_build_object('id', clickname, 'n', coalesce(nome, clickname), 'r', ruolo, 'ti', titolo, 's', sede) order by lower(coalesce(nome, clickname))) from smr_profili where attivo), '[]'),
    'inviti', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'n', nome, 'r', ruolo, 'scade', case when scade > now() then scade end, 's', sede) order by lower(nome)) from smr_inviti), '[]'));
end $function$;
-- saldo = ultimo conteggio a mano + consegnati - ritirati dopo quel momento
CREATE OR REPLACE FUNCTION public.smr_polybox(p_token uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare io bigint := smr_sede(p_token);
begin
  if smr_chi(p_token, 'polybox') is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  return jsonb_build_object('ok', true,
    'clienti', coalesce((select jsonb_agg(jsonb_build_object('c', n.c, 'saldo', coalesce(k.n, 0) + coalesce(m.s, 0), 'conta', k.n, 'conta_at', k.at, 'conta_da', k.da, 'ultimo', m.u, 's', z.s) order by lower(n.c))
      from (select coalesce(giro, nome) c from smr_clienti where attivo union select cliente from smr_polybox_conta union select v.c from smr_polybox_mov() v) n
      left join smr_polybox_conta k on k.cliente = n.c
      left join lateral (select sum(v.dati - v.resi) s, max(v.g) u from smr_polybox_mov() v where v.c = n.c and (k.at is null or v.quando > k.at)) m on true
      left join lateral (select max(sede) s from smr_clienti where lower(coalesce(giro, nome)) = lower(n.c)) z on true where io is null or z.s = io), '[]'),
    'giorni', coalesce((select jsonb_agg(jsonb_build_object('c', y.c, 'g', y.g, 'd', y.d, 'r', y.r) order by y.g desc, lower(y.c)) from (select v.c, v.g, sum(v.dati) d, sum(v.resi) r from smr_polybox_mov() v where v.g > current_date - 14
      and (io is null or exists (select 1 from smr_clienti c where c.sede = io and lower(coalesce(c.giro, c.nome)) = lower(v.c))) group by 1, 2) y), '[]'));
end $function$;
CREATE OR REPLACE FUNCTION public.smr_polybox_conta_set(p_token uuid, p_cliente text, p_n integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare io text := smr_chi(p_token, 'polybox');
begin
  if io is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  if coalesce(p_cliente, '') = '' or char_length(p_cliente) > 80 or p_n is null or p_n < 0 or p_n > 9999
    or (smr_sede(p_token) is not null and not exists (select 1 from smr_clienti where sede = smr_sede(p_token) and lower(coalesce(giro, nome)) = lower(p_cliente))) then return jsonb_build_object('errore', 'dati'); end if;
  insert into smr_polybox_conta (cliente, n, da) values (p_cliente, p_n, io) on conflict (cliente) do update set n = excluded.n, da = excluded.da, at = now();
  return jsonb_build_object('ok', true);
end $function$;
CREATE OR REPLACE FUNCTION public.smr_salva(p_token uuid, p_righe jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare chi text; r jsonb; n int := 0; g date; c bigint; v bigint; io bigint := smr_sede(p_token);
begin
  chi := smr_chi(p_token, 'quantita'); if chi is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  if jsonb_typeof(p_righe) is distinct from 'array' or jsonb_array_length(p_righe) > 1000 then return jsonb_build_object('errore', 'dati'); end if;
  for r in select value from jsonb_array_elements(p_righe) loop
    g := (r->>'g')::date; c := (r->>'c')::bigint;
    continue when io is not null and not exists (select 1 from smr_clienti where id = c and sede = io);   -- cliente di un'altra sede: si scarta, se no la coda del telefono non si svuota più
    if r ? 'nota' then
      if btrim(coalesce(r->>'nota', '')) = '' then delete from smr_note where giorno = g and cliente = c;
      else insert into smr_note (giorno, cliente, nota, da) values (g, c, left(btrim(r->>'nota'), 300), chi)
        on conflict (giorno, cliente) do update set nota = excluded.nota, da = excluded.da, at = now(); end if;
    else
      v := (r->>'v')::bigint;
      if r->>'q' is null then delete from smr_quantita where giorno = g and cliente = c and voce = v;
      else insert into smr_quantita (giorno, cliente, voce, q, da) values (g, c, v, (r->>'q')::numeric, chi)
        on conflict (giorno, cliente, voce) do update set q = excluded.q, da = excluded.da, at = now(); end if;
    end if;
    n := n + 1;
  end loop;
  return jsonb_build_object('ok', true, 'n', n);
exception when others then return jsonb_build_object('errore', 'dati');
end $function$;
CREATE OR REPLACE FUNCTION public.smr_turni_lista(p_token uuid, p_g date, p_dopo timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare io bigint := smr_sede(p_token);
begin
  if smr_chi(p_token, 'giri') is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  return jsonb_build_object('ok', true, 'ora', now(),
    'ids', coalesce((select jsonb_agg(id) from smr_turni where g = p_g and not tolto and (io is null or sede = io)), '[]'),
    'turni', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'chi', coalesce(s.nome, t.chi), 'd', t.d, 'chiuso', t.chiuso, 'at', t.at, 's', t.sede) order by t.at)
      from smr_turni t left join smr_profili s on s.clickname = t.chi where t.g = p_g and not t.tolto and (io is null or t.sede = io) and (p_dopo is null or t.at > p_dopo - interval '5 seconds')), '[]'),
    'foto', coalesce((select jsonb_agg(jsonb_build_array(f.turno, f.tappa, f.cliente)) from smr_ddt f join smr_turni t on t.id = f.turno where t.g = p_g and not t.tolto and (io is null or t.sede = io)), '[]'));
end $function$;
CREATE OR REPLACE FUNCTION public.smr_turno_salva(p_token uuid, p_id uuid, p_g date, p_d jsonb, p_chiuso boolean, p_n bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare io text := lower(smr_chi(p_token, 'giro'));
begin
  if io is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  if p_id is null or p_g is null or p_n is null or jsonb_typeof(p_d->'T') is distinct from 'array' or char_length(p_d::text) > 80000 or p_g > current_date + 1 or p_g < current_date - 60 then return jsonb_build_object('errore', 'dati'); end if;
  if exists (select 1 from smr_turni where id = p_id and chi <> io) then return jsonb_build_object('errore', 'dati'); end if;
  insert into smr_turni (id, chi, g, d, chiuso, n, sede) values (p_id, io, p_g, p_d, coalesce(p_chiuso, false), p_n,
    coalesce((select (v.d->'giri'->(p_d->>'k')->>'sede')::bigint from smr_giri_dati v), smr_sede(p_token)))   -- la sede resta quella del giro quando è iniziato
    on conflict (id) do update set d = excluded.d, chiuso = excluded.chiuso, n = excluded.n, at = now() where smr_turni.n <= excluded.n;
  return jsonb_build_object('ok', true);
end $function$;
CREATE OR REPLACE FUNCTION public.smr_turno_via(p_token uuid, p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if smr_chi(p_token, 'persone') is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  update smr_turni set tolto = true, at = now() where id = p_id; return jsonb_build_object('ok', true);
end $function$;

revoke all on function public.smr_ruoli(), public.smr_funzioni(text), public.smr_chi(uuid, text), public.smr_capo(uuid), public.smr_polybox_mov() from public, anon, authenticated;

-- programma dei giri (11.8): chi ha la funzione «programma» crea, cambia, assegna; ogni cambio resta in smr_giri_storia
create table if not exists public.smr_giri_storia (
  id bigint generated always as identity primary key, at timestamptz not null default now(), da text not null, tipo text not null, nome text not null, prima jsonb, dopo jsonb);
alter table public.smr_giri_storia enable row level security;
revoke all on public.smr_giri_storia from anon, authenticated;
-- un giro è di un giorno («data») o si ripete («sett», 0 = domenica); «da» = giro normale che sostituisce quel giorno, «annullato» = quel giorno non si fa
CREATE OR REPLACE FUNCTION public.smr_giro_ok(g jsonb, l jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
begin
  if jsonb_typeof(g) is distinct from 'object' or char_length(g::text) > 30000 then return false; end if;
  if jsonb_typeof(g->'nome') is distinct from 'string' or char_length(btrim(g->>'nome')) not between 1 and 79 or jsonb_typeof(g->'barca') is distinct from 'string' or char_length(btrim(g->>'barca')) not between 1 and 40 or char_length(coalesce(g->>'chi', '')) > 60 then return false; end if;
  if (g ? 'data') = (g ? 'sett') then return false; end if;
  if g ? 'data' then if g->>'data' !~ '^\d{4}-\d\d-\d\d$' or (g->>'data')::date is null then return false; end if;
  else if jsonb_typeof(g->'sett') is distinct from 'array' or exists (select 1 from jsonb_array_elements(g->'sett') x where x::text !~ '^[0-6]$') then return false; end if; end if;
  if jsonb_typeof(g->'tappe') is distinct from 'array' or jsonb_array_length(g->'tappe') not between 1 and 60 then return false; end if;
  return not exists (select 1 from jsonb_array_elements(g->'tappe') t where coalesce(t->>'t', '') !~ '^([01]\d|2[0-3]):[0-5]\d$' or coalesce(t->>'max', '00:00') !~ '^([01]\d|2[0-3]):[0-5]\d$' or not l ? coalesce(t->>'n', '') or char_length(coalesce(t->>'nota', '')) > 300);
exception when others then return false;
end $function$;
CREATE OR REPLACE FUNCTION public.smr_programma(p_token uuid, p_g date)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare io bigint := smr_sede(p_token);
begin
  if smr_chi(p_token, 'programma') is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  return jsonb_build_object('ok', true, 'd', (select smr_giri_vis(d, io) from smr_giri_dati where id = 1),
    'persone', coalesce((select jsonb_agg(jsonb_build_object('n', x.n, 'e', x.e, 's', x.s) order by x.r, lower(x.n)) from (
      select coalesce(nome, clickname) n, true e, (ruolo <> 'trasportatore')::int r, case when ruolo <> 'admin' then sede end s from smr_profili where attivo and 'giro' = any(smr_funzioni(ruolo))
      union all select nome, false, (ruolo <> 'trasportatore')::int, case when ruolo <> 'admin' then sede end from smr_inviti where 'giro' = any(smr_funzioni(ruolo))) x where io is null or x.s is null or x.s = io), '[]'),
    'turni', coalesce((select jsonb_agg(jsonb_build_object('k', t.d->>'k', 'chi', coalesce(s.nome, t.chi), 'chiuso', t.chiuso)) from smr_turni t left join smr_profili s on s.clickname = t.chi where t.g = p_g and not t.tolto and (io is null or t.sede = io)), '[]'));
end $function$;
-- p_prima = com'era quando si è aperto: se nel frattempo l'ha cambiato un altro non si sovrascrive
CREATE OR REPLACE FUNCTION public.smr_giro_set(p_token uuid, p_k text, p_giro jsonb, p_prima jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare io text := smr_chi(p_token, 'programma'); v jsonb; g jsonb := nullif(p_giro, 'null'); prima jsonb := nullif(p_prima, 'null'); ora jsonb; sd bigint := smr_sede(p_token);
begin
  if io is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  select d into v from smr_giri_dati where id = 1 for update;
  if v is null or p_k is null or p_k !~ '^[a-z0-9-]{3,60}$' or (g is not null and not smr_giro_ok(g, v->'luoghi')) then return jsonb_build_object('errore', 'dati'); end if;
  ora := v->'giri'->p_k;
  if sd is not null then if ora is not null and ora->>'sede' is distinct from sd::text then return jsonb_build_object('errore', 'non_autorizzato'); end if; if g is not null then g := jsonb_set(g, '{sede}', to_jsonb(sd)); end if;
  elsif g ? 'sede' and not exists (select 1 from smr_sedi where to_jsonb(id) = g->'sede') then return jsonb_build_object('errore', 'dati'); end if;
  if ora is distinct from prima then return jsonb_build_object('errore', 'cambiato'); end if;
  if g is null and (select count(*) from jsonb_object_keys(v->'giri')) < 2 then return jsonb_build_object('errore', 'ultimo'); end if;
  v := case when g is null then v #- array['giri', p_k] else jsonb_set(v, array['giri', p_k], g) end;
  update smr_giri_dati set d = v, at = now() where id = 1;
  insert into smr_giri_storia (da, tipo, nome, prima, dopo) values (io, 'giro', p_k, ora, g);
  return jsonb_build_object('ok', true, 'd', smr_giri_vis(v, sd));
end $function$;
CREATE OR REPLACE FUNCTION public.smr_luogo_set(p_token uuid, p_nome text, p_luogo jsonb, p_prima jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare io text := smr_chi(p_token, 'programma'); v jsonb; l jsonb := nullif(p_luogo, 'null'); prima jsonb := nullif(p_prima, 'null'); ora jsonb; n text := btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g')); c jsonb;
begin
  if io is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  select d into v from smr_giri_dati where id = 1 for update;
  if v is null or char_length(n) not between 1 and 79 then return jsonb_build_object('errore', 'dati'); end if;
  ora := v->'luoghi'->n;
  if prima is null and exists (select 1 from jsonb_object_keys(v->'luoghi') k where lower(k) = lower(n)) then return jsonb_build_object('errore', 'doppio'); end if;
  if ora is distinct from prima then return jsonb_build_object('errore', 'cambiato'); end if;
  if l is null then
    if v->>'base' = n or exists (select 1 from jsonb_each(v->'giri') g, jsonb_array_elements(g.value->'tappe') t where t->>'n' = n) then return jsonb_build_object('errore', 'usato'); end if;
    v := v #- array['luoghi', n];
  else
    select coalesce(jsonb_agg(btrim(x)), '[]') into c from jsonb_array_elements_text(l->'clienti') x where btrim(x) <> '';
    if jsonb_array_length(c) > 20 or exists (select 1 from jsonb_array_elements_text(c) x where char_length(x) > 79) then return jsonb_build_object('errore', 'dati'); end if;
    if l->>'lat' is null then l := jsonb_build_object('clienti', c);
    else if (l->>'lat')::numeric not between -90 and 90 or (l->>'lng')::numeric is null or (l->>'lng')::numeric not between -180 and 180 then return jsonb_build_object('errore', 'dati'); end if;
      l := jsonb_build_object('clienti', c, 'lat', (l->>'lat')::numeric, 'lng', (l->>'lng')::numeric); end if;
    v := jsonb_set(v, array['luoghi', n], l);
  end if;
  update smr_giri_dati set d = v, at = now() where id = 1;
  insert into smr_giri_storia (da, tipo, nome, prima, dopo) values (io, 'luogo', n, ora, l);
  return jsonb_build_object('ok', true, 'd', smr_giri_vis(v, smr_sede(p_token)), 'nome', n);
exception when invalid_text_representation or invalid_parameter_value then return jsonb_build_object('errore', 'dati');
end $function$;
revoke all on function public.smr_giro_ok(jsonb, jsonb) from public, anon, authenticated;

-- attiva una persona col nome utente clickVenice che ha già (11.9): p_invito = riga in attesa da sostituire, null = persona nuova
CREATE OR REPLACE FUNCTION public.smr_persona_attiva(p_token uuid, p_invito bigint, p_nome text, p_ruolo text, p_clickname text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare io text := smr_chi(p_token, 'persone'); capo boolean := smr_capo(p_token); n text := btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g')); c text := lower(btrim(coalesce(p_clickname, ''), ' @')); vecchio text; sd bigint; m profiles%rowtype;
begin
  if io is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  if n = '' or char_length(n) > 60 or c = '' or p_ruolo is null or p_ruolo <> all(smr_ruoli()) then return jsonb_build_object('errore', 'dati'); end if;
  if p_invito is not null then select ruolo, sede into vecchio, sd from smr_inviti where id = p_invito for update; if not found then return jsonb_build_object('errore', 'dati'); end if; end if;
  if not capo and (p_ruolo = 'admin' or vecchio = 'admin') then return jsonb_build_object('errore', 'solo_tropss'); end if;
  select * into m from profiles where lower(clickname) = c and pass_hash is not null;
  if not found then return jsonb_build_object('errore', 'manca_account'); end if;
  if exists (select 1 from smr_profili where attivo and (profilo = m.id or clickname = c)) then return jsonb_build_object('errore', 'gia_usato'); end if;
  insert into smr_profili (clickname, ruolo, attivo, nome, profilo, sede) values (c, p_ruolo, true, n, m.id, sd)
    on conflict (clickname) do update set ruolo = excluded.ruolo, attivo = true, nome = excluded.nome, profilo = excluded.profilo, sede = excluded.sede, titolo = null;
  delete from smr_inviti where id = p_invito;
  return jsonb_build_object('ok', true, 'nome', m.clickname);
end $function$;

-- sedi: elenco coi conti, aggiungere / rinominare / togliere (solo se vuota), sede di una persona e di un cliente
CREATE OR REPLACE FUNCTION public.smr_sedi_lista(p_token uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if smr_chi(p_token, 'sedi') is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  return jsonb_build_object('ok', true, 'sedi', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'n', s.nome,
    'c', (select count(*) from smr_clienti where sede = s.id and attivo), 'p', (select count(*) from smr_profili where sede = s.id and attivo and ruolo <> 'admin') + (select count(*) from smr_inviti where sede = s.id and ruolo <> 'admin'),
    'g', (select count(*) from smr_giri_dati d, jsonb_each(d.d->'giri') g where g.value->>'sede' = s.id::text and not g.value ? 'data')) order by s.id) from smr_sedi s where attivo), '[]'));
end $function$;
CREATE OR REPLACE FUNCTION public.smr_sede_set(p_token uuid, p_id bigint, p_nome text, p_attivo boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n text := btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g')); k bigint; a boolean;
begin
  if smr_chi(p_token, 'sedi') is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  if n = '' or char_length(n) > 60 then return jsonb_build_object('errore', 'dati'); end if;
  select id, attivo into k, a from smr_sedi where lower(nome) = lower(n) and id is distinct from p_id;
  if k is not null then if p_id is not null or a then return jsonb_build_object('errore', 'doppio'); end if; p_id := k; end if;
  if p_attivo is false and (exists (select 1 from smr_clienti where sede = p_id and attivo) or exists (select 1 from smr_profili where sede = p_id and attivo) or exists (select 1 from smr_inviti where sede = p_id)
    or exists (select 1 from smr_giri_dati d, jsonb_each(d.d->'giri') g where g.value->>'sede' = p_id::text)) then return jsonb_build_object('errore', 'sede_usata'); end if;
  if p_id is null then insert into smr_sedi (nome) values (n) returning id into k; else update smr_sedi set nome = n, attivo = coalesce(p_attivo, true) where id = p_id returning id into k; end if;
  if k is null then return jsonb_build_object('errore', 'dati'); end if;
  return jsonb_build_object('ok', true, 'id', k);
end $function$;
CREATE OR REPLACE FUNCTION public.smr_persona_sede(p_token uuid, p_tipo text, p_id text, p_sede bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if smr_chi(p_token, 'persone') is null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  if p_sede is not null and not exists (select 1 from smr_sedi where id = p_sede and attivo) then return jsonb_build_object('errore', 'dati'); end if;
  if p_tipo = 'profilo' then update smr_profili set sede = p_sede where clickname = p_id and attivo;
  elsif p_tipo = 'invito' and p_id ~ '^[0-9]{1,15}$' then update smr_inviti set sede = p_sede where id = p_id::bigint;
  else return jsonb_build_object('errore', 'dati'); end if;
  if not found then return jsonb_build_object('errore', 'dati'); end if;
  return jsonb_build_object('ok', true);
end $function$;
CREATE OR REPLACE FUNCTION public.smr_cliente_sede(p_token uuid, p_id bigint, p_sede bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if coalesce(smr_chi(p_token, 'clienti'), smr_chi(p_token, 'elenchi')) is null or smr_sede(p_token) is not null then return jsonb_build_object('errore', 'non_autorizzato'); end if;
  if not exists (select 1 from smr_sedi where id = p_sede and attivo) then return jsonb_build_object('errore', 'dati'); end if;
  update smr_clienti set sede = p_sede where id = p_id; if not found then return jsonb_build_object('errore', 'dati'); end if;
  return jsonb_build_object('ok', true);
end $function$;
revoke all on function public.smr_sede(uuid), public.smr_giri_vis(jsonb, bigint), public.smr_giri_clienti() from public, anon, authenticated;
