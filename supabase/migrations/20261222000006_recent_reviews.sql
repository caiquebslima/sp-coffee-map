-- Adds the reviews of the last 3 days to the totals, for "Em alta".
drop function public.review_counts();
create function public.review_counts()
returns table (place_id uuid, reviews int, recent int)
language sql
stable
security definer
set search_path = ''
as $$
  select r.place_id, count(*)::int,
    (count(*) filter (where r.created_at > now() - interval '3 days'))::int
  from public.reviews r join public.places p on p.id = r.place_id
  where p.status = 'published'
  group by r.place_id
  order by r.place_id
$$;

grant execute on function public.review_counts() to anon, authenticated, service_role;
