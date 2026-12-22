-- Cafés visitors suggest. Only admins can read them; nothing shows on the site until an admin
-- creates the café.
create table public.place_suggestions (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 2 and 80),
  address text not null check (char_length(address) between 5 and 160),
  created_at timestamptz not null default now()
);
alter table public.place_suggestions enable row level security;
create policy "admins read suggestions" on public.place_suggestions for select to authenticated
  using (public.is_admin());
create policy "admins delete suggestions" on public.place_suggestions for delete to authenticated
  using (public.is_admin());
revoke all on public.place_suggestions from anon, authenticated;
grant select, delete on public.place_suggestions to authenticated;
grant all on public.place_suggestions to service_role;

create function public.save_suggestion(p_name text, p_address text, p_net_hash text)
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

  -- Shares the hourly limit with reviews.
  perform pg_advisory_xact_lock(hashtextextended(p_net_hash, 0));
  delete from public.submission_log where created_at < now() - interval '24 hours';
  if (select count(*) from public.submission_log
      where net_hash = p_net_hash and created_at > now() - interval '1 hour') >= 10 then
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

revoke execute on function public.save_suggestion(text, text, text) from public, anon, authenticated;
grant execute on function public.save_suggestion(text, text, text) to service_role;
