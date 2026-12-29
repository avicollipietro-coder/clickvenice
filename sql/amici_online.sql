-- Amici online (11.96): chi è online nell'app e inviti a giocare insieme nella Storia. Tabelle chiuse, si passa solo dalla funzione `gtv_amici`.
-- Mai salvare qui la posizione di nessuno: chi gioca insieme se la scambia nella stanza (canale dal vivo col codice segreto), solo dopo il sì.
create table if not exists public.gtv_amici_on(id text primary key, chiave text not null, profilo bigint references public.profiles(id) on delete cascade, nome text not null, st smallint not null default 0, visto timestamptz not null default now());
create table if not exists public.gtv_amici_inv(id bigserial primary key, da text not null, da_nome text not null, a text not null, a_prof bigint, stanza text not null, stato smallint not null default 0, at timestamptz not null default now());
create index if not exists gtv_amici_inv_a on public.gtv_amici_inv(a, at); create index if not exists gtv_amici_inv_da on public.gtv_amici_inv(da, at);
alter table public.gtv_amici_on enable row level security; alter table public.gtv_amici_inv enable row level security;
revoke all on public.gtv_amici_on, public.gtv_amici_inv from public, anon, authenticated; revoke all on sequence public.gtv_amici_inv_id_seq from public, anon, authenticated;

-- un invito vale per la persona, non per il telefono (`a_prof`): chi ha appena riaperto l'app lo riceve lo stesso
-- p_st: 0 nell'app, 1 nella Storia, 2 occupato (Battle Royale, duello, la tua posizione), 9 = non farmi vedere
create or replace function public.gtv_amici(p_token uuid, p_id text, p_chiave text, p_nome text, p_st int, p_lista boolean default false, p_invita text default null, p_stanza text default null, p_risp bigint default null, p_si boolean default null, p_n int default 0)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare m public.profiles; nm text; r jsonb := '[]'; inv jsonb; ri jsonb; esito text; q int; t public.gtv_amici_on; v public.gtv_amici_inv; st0 text; u bigint; tot int;
begin
  if p_id !~ '^[A-Z0-9]{8,12}$' or p_chiave !~ '^[A-Z0-9]{16,40}$' then return jsonb_build_object('errore','dati'); end if;
  select * into m from public.profiles where owner_token = p_token;
  nm := coalesce(m.clickname, nullif(left(btrim(regexp_replace(coalesce(p_nome,''), '[^[:alnum:]_. -]', '', 'g')), 14), ''));
  if m.id is null and nm is not null and exists (select 1 from public.profiles where lower(clickname) = lower(nm)) then return jsonb_build_object('errore','nome'); end if;
  if coalesce(p_st,0) = 9 or nm is null then delete from public.gtv_amici_on where id = p_id and chiave = p_chiave;
  else
    insert into public.gtv_amici_on(id, chiave, profilo, nome, st) values (p_id, p_chiave, m.id, nm, greatest(0, least(2, coalesce(p_st,0))))
    on conflict (id) do update set profilo = excluded.profilo, nome = excluded.nome, st = excluded.st, visto = now() where public.gtv_amici_on.chiave = excluded.chiave;
    if not exists (select 1 from public.gtv_amici_on where id = p_id and chiave = p_chiave) then return jsonb_build_object('errore','id'); end if;
  end if;
  if random() < .02 then delete from public.gtv_amici_on where visto < now() - interval '1 hour'; delete from public.gtv_amici_inv where at < now() - interval '1 day'; end if;

  if p_invita is not null and p_stanza ~ '^[A-Z0-9]{12,20}$' and nm is not null and coalesce(p_st,0) = 1 then
    select * into t from public.gtv_amici_on where id = p_invita and id <> p_id and visto > now() - interval '90 seconds';
    select count(*) into q from public.gtv_amici_inv where da = p_id and at > now() - interval '1 minute';
    if t.id is null then esito := 'via'; elsif t.st = 2 then esito := 'occupato'; elsif q >= 8 then esito := 'troppi';
    elsif m.id is not null and t.profilo is not null and exists (select 1 from public.blocks b where (b.from_id = m.id and b.to_id = t.profilo) or (b.from_id = t.profilo and b.to_id = m.id)) then esito := 'via';
    elsif exists (select 1 from public.gtv_amici_inv where da = p_id and a = p_invita and stato = 0 and at > now() - interval '2 minutes') then esito := 'ok';
    elsif (select count(*) from public.gtv_amici_inv where da = p_id and a = p_invita and stato = 2 and at > now() - interval '5 minutes') >= 2 then esito := 'no';
    else insert into public.gtv_amici_inv(da, da_nome, a, a_prof, stanza) values (p_id, nm, p_invita, t.profilo, p_stanza); esito := 'ok'; end if;
  end if;
  if p_risp is not null and p_si is not null and exists (select 1 from public.gtv_amici_on where id = p_id and chiave = p_chiave) then
    update public.gtv_amici_inv set stato = case when p_si then 1 else 2 end, at = now(), a = p_id where id = p_risp and (a = p_id or a_prof = m.id) and stato = 0 and at > now() - interval '150 seconds' returning * into v;
    if v.id is null then esito := 'scaduto'; elsif p_si then esito := 'entra'; st0 := v.stanza; else esito := 'ok'; end if;
  end if;
  if exists (select 1 from public.gtv_amici_on where id = p_id and chiave = p_chiave) then
    select jsonb_agg(jsonb_build_array(i.id, i.da, i.da_nome) order by i.id) into inv from public.gtv_amici_inv i where (i.a = p_id or i.a_prof = m.id) and i.stato = 0 and i.at > now() - interval '2 minutes';
    select jsonb_agg(jsonb_build_array(i.id, i.a, o.nome, i.stato, i.stanza) order by i.id) into ri from public.gtv_amici_inv i left join public.gtv_amici_on o on o.id = i.a where i.da = p_id and i.stato in (1,2) and i.at > now() - interval '60 seconds';
  end if;
  if p_lista then
    select coalesce(jsonb_agg(x.j order by x.am desc, x.st = 1 desc, lower(x.nome)), '[]') into r from (
      select o.nome, o.st, public.is_friend(coalesce(m.id,-1), coalesce(o.profilo,-2)) am, jsonb_build_array(o.id, o.nome, o.profilo is not null, o.st, public.is_friend(coalesce(m.id,-1), coalesce(o.profilo,-2))) j
      from (select distinct on (coalesce(profilo::text, id)) * from public.gtv_amici_on where visto > now() - interval '90 seconds' and id <> p_id order by coalesce(profilo::text, id), (visto > now() - interval '45 seconds') desc, st desc, visto desc) o
      where (m.id is null or o.profilo is null or (o.profilo <> m.id and not exists (select 1 from public.blocks b where (b.from_id = m.id and b.to_id = o.profilo) or (b.from_id = o.profilo and b.to_id = m.id)))) limit 80) x;
  end if;
  select count(distinct coalesce(profilo::text, id)) into tot from public.gtv_amici_on where visto > now() - interval '90 seconds' and id <> p_id and (m.id is null or profilo is distinct from m.id);
  if coalesce(p_n,0) > 0 then insert into public.gtv_online_uso(mese, n) values (to_char(now() at time zone 'utc','YYYY-MM'), least(p_n, 1500)) on conflict (mese) do update set n = public.gtv_online_uso.n + excluded.n; end if;
  select n into u from public.gtv_online_uso where mese = to_char(now() at time zone 'utc','YYYY-MM');
  return jsonb_strip_nulls(jsonb_build_object('l', case when p_lista then r end, 'tot', tot, 'inv', inv, 'ri', ri, 'esito', esito, 'stanza', st0, 'da', v.da, 'chiuso', case when coalesce(u,0) >= 1400000 then true end));
end $f$;
revoke all on function public.gtv_amici(uuid,text,text,text,int,boolean,text,text,bigint,boolean,int) from public; grant execute on function public.gtv_amici(uuid,text,text,text,int,boolean,text,text,bigint,boolean,int) to anon, authenticated;
