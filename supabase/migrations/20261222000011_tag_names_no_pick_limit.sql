-- The same tags say what was good and what could be better, so their names carry no praise.
update public.tags set label = 'Preço' where slug = 'preco';
update public.tags set label = 'Tranquilidade' where slug = 'tranquilo';
update public.tags set label = 'Arquitetura' where slug = 'arquitetura';
update public.tags set label = 'Baristas' where slug = 'baristas';

-- Any number of tags may be picked (at least one liked). Typed specialties stay at 3, since each new
-- name waits for an admin.
create or replace function public.save_review(
  p_place uuid,
  p_place_hash text,
  p_net_hash text,
  p_liked text[],
  p_improve text[],
  p_dishes jsonb default '[]'
)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_liked text[] := coalesce(p_liked, '{}');
  v_all text[] := coalesce(p_liked, '{}') || coalesce(p_improve, '{}');
  v_dishes jsonb := coalesce(p_dishes, '[]');
  v_typed text[];
  v_id bigint;
begin
  if jsonb_typeof(v_dishes) <> 'array' or jsonb_array_length(v_dishes) > 3 then
    return 'invalid';
  end if;
  select coalesce(array_agg(d ->> 'slug'), '{}') into v_typed from jsonb_array_elements(v_dishes) d;

  if coalesce(p_place_hash, '') = '' or coalesce(p_net_hash, '') = ''
    or cardinality(v_liked) + cardinality(v_typed) < 1
    -- repeats (also across the three lists) and nulls
    or (select count(distinct x) from unnest(v_all || v_typed) x)
      <> cardinality(v_all) + cardinality(v_typed)
    or (select count(*) from public.tags where active and slug = any (v_all)) <> cardinality(v_all)
    or exists (
      select 1 from jsonb_array_elements(v_dishes) d
      where coalesce(d ->> 'slug', '') !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
        or char_length(coalesce(d ->> 'label', '')) not between 2 and 40
    )
    or not exists (select 1 from public.places where id = p_place and status = 'published')
  then
    return 'invalid';
  end if;

  insert into public.reviews (place_id, place_hash) values (p_place, p_place_hash)
    on conflict do nothing returning id into v_id;
  if v_id is null then
    return 'duplicate';
  end if;
  insert into public.tags (slug, label, position, kind, active)
    select d ->> 'slug', d ->> 'label', 100, 'prato', false from jsonb_array_elements(v_dishes) d
    on conflict (slug) do nothing;
  insert into public.review_tags (review_id, tag_id, kind)
    select v_id, t.id, case when t.slug = any (coalesce(p_improve, '{}')) then 'improve' else 'liked' end
    from public.tags t where t.slug = any (v_all || v_typed);
  return 'ok';
end $$;
