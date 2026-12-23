-- "Opções veganas" and "Chás" come right after matcha, among the first filters.
update public.tags set position = position + 2 where kind <> 'prato' and position >= 2;
insert into public.tags (slug, label, position, kind) values
  ('opcoes-veganas', 'Opções veganas', 2, 'item'),
  ('chas', 'Chás', 3, 'item')
-- A reviewer may already have typed one of them.
on conflict (slug) do update
  set label = excluded.label, position = excluded.position, kind = 'item', active = true, rejected = false;

-- A suggestion carries the visitor's first review; it is published when an admin creates the café.
alter table public.place_suggestions
  add column liked text[] not null default '{}',
  add column improve text[] not null default '{}',
  add column dishes jsonb not null default '[]';

-- The defaults keep the previous version of the site working until the new one is live.
drop function public.save_suggestion(text, text, text);
create function public.save_suggestion(
  p_name text,
  p_address text,
  p_net_hash text,
  p_liked text[] default '{}',
  p_improve text[] default '{}',
  p_dishes jsonb default '[]'
)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_all text[] := coalesce(p_liked, '{}') || coalesce(p_improve, '{}');
  v_dishes jsonb := coalesce(p_dishes, '[]');
begin
  if jsonb_typeof(v_dishes) <> 'array' or jsonb_array_length(v_dishes) > 3 then
    return 'invalid';
  end if;
  if coalesce(p_net_hash, '') = ''
    or char_length(coalesce(p_name, '')) not between 2 and 80
    or char_length(coalesce(p_address, '')) not between 5 and 160
    or (select count(distinct x) from unnest(v_all) x) <> cardinality(v_all)
    or (select count(*) from public.tags where active and slug = any (v_all)) <> cardinality(v_all)
    or exists (
      select 1 from jsonb_array_elements(v_dishes) d
      where coalesce(d ->> 'slug', '') !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
        or char_length(coalesce(d ->> 'label', '')) not between 2 and 40
    )
  then
    return 'invalid';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_net_hash, 0));
  delete from public.submission_log where created_at < now() - interval '24 hours';
  if (select count(*) from public.submission_log
      where net_hash = p_net_hash and created_at > now() - interval '1 hour') >= 10
    or (select count(*) from public.place_suggestions) >= 200
  then
    return 'rate_limited';
  end if;

  if exists (select 1 from public.place_suggestions
      where lower(name) = lower(p_name) and lower(address) = lower(p_address)) then
    return 'duplicate';
  end if;
  insert into public.place_suggestions (name, address, liked, improve, dishes)
    values (p_name, p_address, coalesce(p_liked, '{}'), coalesce(p_improve, '{}'), v_dishes);
  insert into public.submission_log (net_hash) values (p_net_hash);
  return 'ok';
end $$;
revoke execute on function public.save_suggestion(text, text, text, text[], text[], jsonb)
  from public, anon, authenticated;
grant execute on function public.save_suggestion(text, text, text, text[], text[], jsonb)
  to service_role;

-- The café made from a suggestion receives its review, and the suggestion is done with.
create function public.adopt_suggestion(p_suggestion bigint, p_place uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.place_suggestions;
  v_id bigint;
  v_typed text[];
begin
  if not public.is_admin() then
    raise exception 'admins only';
  end if;
  delete from public.place_suggestions where id = p_suggestion returning * into s;
  if not found or cardinality(s.liked) + jsonb_array_length(s.dishes) = 0 then
    return;
  end if;
  insert into public.reviews (place_id, place_hash, created_at, day)
    values (p_place, 'sugestao:' || s.id, s.created_at,
      (s.created_at at time zone 'America/Sao_Paulo')::date)
    returning id into v_id;
  insert into public.tags (slug, label, position, kind, active)
    select d ->> 'slug', d ->> 'label', 100, 'prato', false from jsonb_array_elements(s.dishes) d
    on conflict (slug) do nothing;
  select coalesce(array_agg(d ->> 'slug'), '{}') into v_typed from jsonb_array_elements(s.dishes) d;
  insert into public.review_tags (review_id, tag_id, kind)
    select v_id, t.id, case when t.slug = any (s.improve) then 'improve' else 'liked' end
    from public.tags t where t.slug = any (s.liked || s.improve || v_typed);
end $$;
revoke execute on function public.adopt_suggestion(bigint, uuid) from public, anon;
grant execute on function public.adopt_suggestion(bigint, uuid) to authenticated;
