-- À coller une fois dans Supabase > SQL Editor, puis Run.
-- La table n'est lisible par personne directement : il faut passer par les deux fonctions, avec le bon code.
create table if not exists public.progression (
  cle text primary key,
  etat jsonb not null,
  t bigint not null,
  maj timestamptz not null default now()
);
alter table public.progression enable row level security;
revoke all on public.progression from public, anon, authenticated;

create or replace function public.lire_progression(code text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select etat from public.progression
  where cle = encode(sha256(convert_to(code, 'UTF8')), 'hex');
$$;

-- Rend null si c'est enregistré, sinon la version plus récente qu'un autre appareil a envoyée.
create or replace function public.ecrire_progression(code text, nouveau jsonb, base bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  k text := encode(sha256(convert_to(code, 'UTF8')), 'hex');
  v public.progression;
begin
  if code !~ '^[a-z0-9]{16}$' then raise exception 'code invalide'; end if;
  if length(nouveau::text) > 2000000 then raise exception 'trop volumineux'; end if;
  if (nouveau->>'t') is null then raise exception 'format invalide'; end if;
  perform pg_advisory_xact_lock(4207);
  select * into v from public.progression where cle = k;
  if not found then
    if (select count(*) from public.progression) >= 10 then raise exception 'limite de 10 codes'; end if;
    insert into public.progression (cle, etat, t) values (k, nouveau, (nouveau->>'t')::bigint);
    return null;
  end if;
  if v.t <> base then return v.etat; end if;
  update public.progression set etat = nouveau, t = (nouveau->>'t')::bigint, maj = now() where cle = k;
  return null;
end;
$$;

revoke all on function public.lire_progression(text) from public;
revoke all on function public.ecrire_progression(text, jsonb, bigint) from public;
grant execute on function public.lire_progression(text) to anon, authenticated;
grant execute on function public.ecrire_progression(text, jsonb, bigint) to anon, authenticated;
