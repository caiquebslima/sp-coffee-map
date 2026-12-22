-- One photo of each café's front. Visitors may send one while a café has none; nothing shows until an
-- admin approves. All writes come from the server (service role), after its own checks.
create table public.place_photos (
  id bigint generated always as identity primary key,
  place_id uuid not null references public.places (id) on delete cascade,
  path text not null unique,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index one_photo_per_place on public.place_photos (place_id) where approved;
alter table public.place_photos enable row level security;
create policy "read approved photos" on public.place_photos for select to anon, authenticated
  using (approved or public.is_admin());
revoke all on public.place_photos from anon, authenticated;
grant select on public.place_photos to anon, authenticated;
grant all on public.place_photos to service_role;

-- Public to read by exact address (random names, no listing); no one but the server can write.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('photos', 'photos', true, 2097152, array['image/webp'])
  on conflict (id) do nothing;

create function public.save_photo(p_place uuid, p_path text, p_net_hash text)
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

  -- Shares the hourly limit with suggestions.
  perform pg_advisory_xact_lock(hashtextextended(p_net_hash, 0));
  delete from public.submission_log where created_at < now() - interval '24 hours';
  if (select count(*) from public.submission_log
      where net_hash = p_net_hash and created_at > now() - interval '1 hour') >= 10 then
    return 'rate_limited';
  end if;

  if exists (select 1 from public.place_photos where place_id = p_place and approved) then
    return 'taken';
  end if;
  if (select count(*) from public.place_photos where place_id = p_place) >= 5 then
    return 'full';
  end if;
  insert into public.place_photos (place_id, path) values (p_place, p_path);
  insert into public.submission_log (net_hash) values (p_net_hash);
  return 'ok';
end $$;

revoke execute on function public.save_photo(uuid, text, text) from public, anon, authenticated;
grant execute on function public.save_photo(uuid, text, text) to service_role;
