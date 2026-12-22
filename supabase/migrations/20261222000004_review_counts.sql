-- How many reviews each published place has. Security definer: visitors see totals, never reviews.
create function public.review_counts()
returns table (place_id uuid, reviews int)
language sql
stable
security definer
set search_path = ''
as $$
  select r.place_id, count(*)::int
  from public.reviews r join public.places p on p.id = r.place_id
  where p.status = 'published'
  group by r.place_id
  order by r.place_id
$$;

grant execute on function public.review_counts() to anon, authenticated, service_role;
