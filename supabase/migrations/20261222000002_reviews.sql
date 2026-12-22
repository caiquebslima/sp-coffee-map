-- Saving a review. Only the server may call it (it has already checked the captcha and made the hashes).
create function public.save_review(
  p_place uuid,
  p_place_hash text,
  p_net_hash text,
  p_liked text[],
  p_improve text[]
)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_liked text[] := coalesce(p_liked, '{}');
  v_all text[] := coalesce(p_liked, '{}') || coalesce(p_improve, '{}');
  v_id bigint;
begin
  if coalesce(p_place_hash, '') = '' or coalesce(p_net_hash, '') = ''
    or cardinality(v_liked) not between 1 and 5
    or cardinality(v_all) - cardinality(v_liked) > 5
    -- repeats (also across the two lists) and nulls
    or (select count(distinct x) from unnest(v_all) x) <> cardinality(v_all)
    or (select count(*) from public.tags where active and slug = any (v_all)) <> cardinality(v_all)
    or not exists (select 1 from public.places where id = p_place and status = 'published')
  then
    return 'invalid';
  end if;

  -- One at a time per network, so parallel requests can't slip past the limit.
  perform pg_advisory_xact_lock(hashtextextended(p_net_hash, 0));
  delete from public.submission_log where created_at < now() - interval '24 hours';
  if (select count(*) from public.submission_log
      where net_hash = p_net_hash and created_at > now() - interval '1 hour') >= 10 then
    return 'rate_limited';
  end if;

  insert into public.reviews (place_id, place_hash) values (p_place, p_place_hash)
    on conflict do nothing returning id into v_id;
  if v_id is null then
    return 'duplicate';
  end if;
  insert into public.review_tags (review_id, tag_id, kind)
    select v_id, t.id, case when t.slug = any (v_liked) then 'liked' else 'improve' end
    from public.tags t where t.slug = any (v_all);
  insert into public.submission_log (net_hash) values (p_net_hash);
  return 'ok';
end $$;

revoke execute on function public.save_review(uuid, text, text, text[], text[])
  from public, anon, authenticated;
grant execute on function public.save_review(uuid, text, text, text[], text[]) to service_role;

-- One row per published place. A tag shows when set by hand, or picked by reviews from at least
-- 3 networks on 3 different days. Security definer: visitors can't read reviews themselves.
create function public.place_badges()
returns table (place_id uuid, badges text[], improve text[], liked_counts jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  with picked as (
    select r.place_id, rt.tag_id, rt.kind,
      count(distinct r.place_hash) as people, count(distinct r.day) as days
    from public.reviews r join public.review_tags rt on rt.review_id = r.id
    group by 1, 2, 3
  ),
  shown as (
    select k.place_id, k.tag_id, k.kind from picked k where k.people >= 3 and k.days >= 3
    union
    select h.place_id, h.tag_id, 'liked' from public.place_tags h
  )
  select
    p.id,
    coalesce((select array_agg(t.slug order by t.position) from shown s
      join public.tags t on t.id = s.tag_id and t.active
      where s.place_id = p.id and s.kind = 'liked'), '{}'),
    coalesce((select array_agg(t.slug order by t.position) from shown s
      join public.tags t on t.id = s.tag_id and t.active
      where s.place_id = p.id and s.kind = 'improve'), '{}'),
    coalesce((select jsonb_object_agg(t.slug, k.people) from picked k
      join public.tags t on t.id = k.tag_id and t.active
      where k.place_id = p.id and k.kind = 'liked'), '{}'::jsonb)
  from public.places p
  where p.status = 'published'
  order by p.id
$$;

grant execute on function public.place_badges() to anon, authenticated, service_role;
