-- Items a reviewer types ("Tuna melt", "Pão na chapa"): tags of kind 'prato'. A new name is stored
-- inactive and nobody but an admin can read it until approved. Rejected names are remembered, so
-- typing them again doesn't queue them again.
alter table public.tags drop constraint tags_kind_check;
alter table public.tags add constraint tags_kind_check check (kind in ('item', 'lugar', 'prato'));
alter table public.tags add column rejected boolean not null default false;

drop policy "read tags" on public.tags;
create policy "read tags" on public.tags for select to anon, authenticated
  using (kind <> 'prato' or active or public.is_admin());
create policy "admins decide typed items" on public.tags for update to authenticated
  using (kind = 'prato' and public.is_admin()) with check (kind = 'prato' and public.is_admin());
grant update (label, active, rejected) on public.tags to authenticated;

drop function public.save_review(uuid, text, text, text[], text[]);
create function public.save_review(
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
    or cardinality(v_liked) + cardinality(v_typed) not between 1 and 5
    or cardinality(v_all) - cardinality(v_liked) > 5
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
  insert into public.tags (slug, label, position, kind, active)
    select d ->> 'slug', d ->> 'label', 100, 'prato', false from jsonb_array_elements(v_dishes) d
    on conflict (slug) do nothing;
  insert into public.review_tags (review_id, tag_id, kind)
    select v_id, t.id, case when t.slug = any (coalesce(p_improve, '{}')) then 'improve' else 'liked' end
    from public.tags t where t.slug = any (v_all || v_typed);
  insert into public.submission_log (net_hash) values (p_net_hash);
  return 'ok';
end $$;

revoke execute on function public.save_review(uuid, text, text, text[], text[], jsonb)
  from public, anon, authenticated;
grant execute on function public.save_review(uuid, text, text, text[], text[], jsonb) to service_role;
