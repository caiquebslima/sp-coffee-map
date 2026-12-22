-- Limits against scripts: nothing is stored before the limits are checked, and the queues that wait
-- for an admin have a ceiling.

-- One row per review, only to count them. The time is rounded to the hour so a row can't be matched
-- to the review it came from.
create table public.review_log (
  id bigint generated always as identity primary key,
  net_hash text not null,
  created_at timestamptz not null default date_trunc('hour', now())
);
create index review_log_net_time on public.review_log (net_hash, created_at);
alter table public.review_log enable row level security;
revoke all on public.review_log from anon, authenticated;
grant all on public.review_log to service_role;

-- 30 reviews an hour and 100 a day per network; at most 200 typed specialties waiting.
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

  perform pg_advisory_xact_lock(hashtextextended(p_net_hash, 0));
  delete from public.review_log where created_at < now() - interval '24 hours';
  if (select count(*) from public.review_log
      where net_hash = p_net_hash and created_at >= date_trunc('hour', now())) >= 30
    or (select count(*) from public.review_log where net_hash = p_net_hash) >= 100
  then
    return 'rate_limited';
  end if;

  insert into public.reviews (place_id, place_hash) values (p_place, p_place_hash)
    on conflict do nothing returning id into v_id;
  if v_id is null then
    return 'duplicate';
  end if;
  insert into public.review_log (net_hash) values (p_net_hash);
  -- With the queue full, the review is saved without its new names.
  if (select count(*) from public.tags where kind = 'prato' and not active and not rejected) < 200 then
    insert into public.tags (slug, label, position, kind, active)
      select d ->> 'slug', d ->> 'label', 100, 'prato', false from jsonb_array_elements(v_dishes) d
      on conflict (slug) do nothing;
  end if;
  insert into public.review_tags (review_id, tag_id, kind)
    select v_id, t.id, case when t.slug = any (coalesce(p_improve, '{}')) then 'improve' else 'liked' end
    from public.tags t where t.slug = any (v_all || v_typed);
  return 'ok';
end $$;

-- At most 200 suggestions waiting.
create or replace function public.save_suggestion(p_name text, p_address text, p_net_hash text)
returns text
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(p_net_hash, '') = ''
    or char_length(coalesce(p_name, '')) not between 2 and 80
    or char_length(coalesce(p_address, '')) not between 5 and 160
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
  insert into public.place_suggestions (name, address) values (p_name, p_address);
  insert into public.submission_log (net_hash) values (p_net_hash);
  return 'ok';
end $$;

-- Asked before a photo is decoded or stored. Every try counts, accepted or not.
create function public.photo_gate(p_place uuid, p_net_hash text)
returns text
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(p_net_hash, '') = ''
    or not exists (select 1 from public.places where id = p_place and status = 'published')
  then
    return 'invalid';
  end if;

  -- Shares the hourly limit with suggestions.
  perform pg_advisory_xact_lock(hashtextextended(p_net_hash, 0));
  delete from public.submission_log where created_at < now() - interval '24 hours';
  if (select count(*) from public.submission_log
      where net_hash = p_net_hash and created_at > now() - interval '1 hour') >= 10 then
    return 'rate_limited';
  end if;
  insert into public.submission_log (net_hash) values (p_net_hash);

  if exists (select 1 from public.place_photos where place_id = p_place and approved) then
    return 'taken';
  end if;
  -- 5 waiting per café, 100 in all.
  if (select count(*) from public.place_photos where place_id = p_place) >= 5
    or (select count(*) from public.place_photos where not approved) >= 100
  then
    return 'full';
  end if;
  return 'ok';
end $$;
revoke execute on function public.photo_gate(uuid, text) from public, anon, authenticated;
grant execute on function public.photo_gate(uuid, text) to service_role;

-- Records the stored file, checking again; the try was already counted by photo_gate.
create or replace function public.save_photo(p_place uuid, p_path text, p_net_hash text)
returns text
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(p_net_hash, '') = '' or coalesce(p_path, '') = ''
    or not exists (select 1 from public.places where id = p_place and status = 'published')
  then
    return 'invalid';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_place::text, 1));
  if exists (select 1 from public.place_photos where place_id = p_place and approved) then
    return 'taken';
  end if;
  if (select count(*) from public.place_photos where place_id = p_place) >= 5 then
    return 'full';
  end if;
  insert into public.place_photos (place_id, path) values (p_place, p_path);
  return 'ok';
end $$;
