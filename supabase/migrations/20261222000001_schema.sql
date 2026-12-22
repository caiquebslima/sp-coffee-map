-- Tables, access rules and grants. Every grant is explicit.

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  franchise boolean not null default false
);

create table public.places (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  unit text,
  slug text not null unique,
  instagram text check (instagram ~ '^https://'),
  address text,
  neighborhood text,
  lat double precision,
  lng double precision,
  maps_url text check (maps_url ~ '^https://'),
  status text not null default 'draft' check (status in ('published', 'draft', 'closed')),
  import_key text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or (address is not null and lat is not null and lng is not null))
);

create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;
create trigger places_updated before update on public.places
  for each row execute function public.touch_updated_at();

-- A new tag is a new row; retire one with active = false (reviews keep pointing at it).
create table public.tags (
  id smallint generated always as identity primary key,
  slug text not null unique,
  label text not null,
  position int not null,
  kind text not null check (kind in ('item', 'lugar')),
  active boolean not null default true
);
insert into public.tags (slug, label, position, kind) values
  ('matcha', 'Bom matcha', 1, 'item'),
  ('chai', 'Chai da casa', 2, 'item'),
  ('latte', 'Latte', 3, 'item'),
  ('cappuccino', 'Cappuccino', 4, 'item'),
  ('coado', 'Coado', 5, 'item'),
  ('doces', 'Doces', 6, 'item'),
  ('preco', 'Preço bom', 7, 'lugar'),
  ('wifi', 'Wifi', 8, 'lugar'),
  ('tomadas', 'Tomadas', 9, 'lugar'),
  ('refil', 'Refil de café', 10, 'lugar'),
  ('tranquilo', 'Lugar tranquilo', 11, 'lugar'),
  ('arquitetura', 'Arquitetura bonita', 12, 'lugar'),
  ('baristas', 'Baristas amigáveis', 13, 'lugar');

-- Badges set by hand.
create table public.place_tags (
  place_id uuid not null references public.places (id) on delete cascade,
  tag_id smallint not null references public.tags (id),
  primary key (place_id, tag_id)
);

-- Every review is kept as sent; totals are computed from these rows.
create table public.reviews (
  id bigint generated always as identity primary key,
  place_id uuid not null references public.places (id) on delete restrict,
  place_hash text not null,
  created_at timestamptz not null default now(),
  day date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  unique (place_id, place_hash, day)
);

create table public.review_tags (
  review_id bigint not null references public.reviews (id) on delete cascade,
  tag_id smallint not null references public.tags (id) on delete restrict,
  kind text not null check (kind in ('liked', 'improve')),
  primary key (review_id, tag_id)
);

-- Hourly rate limit. No place or review id; rows are deleted after 24 h.
create table public.submission_log (
  id bigint generated always as identity primary key,
  net_hash text not null,
  created_at timestamptz not null default now()
);
create index submission_log_net_time on public.submission_log (net_hash, created_at);

create table public.admins (email text primary key);
create table public.dev_settings (key text primary key, value text not null);

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins a where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
  and (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'provider', '') = 'google'
    or exists (select 1 from public.dev_settings s where s.key = 'allow_password_admins' and s.value = 'true')
  )
$$;

alter table public.brands enable row level security;
alter table public.places enable row level security;
alter table public.tags enable row level security;
alter table public.place_tags enable row level security;
alter table public.reviews enable row level security;
alter table public.review_tags enable row level security;
alter table public.submission_log enable row level security;
alter table public.admins enable row level security;
alter table public.dev_settings enable row level security;

create policy "read brands" on public.brands for select to anon, authenticated using (true);
create policy "admins add brands" on public.brands for insert to authenticated
  with check (public.is_admin());
create policy "admins edit brands" on public.brands for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "read published places" on public.places for select to anon, authenticated
  using (status = 'published' or public.is_admin());
create policy "admins add places" on public.places for insert to authenticated
  with check (public.is_admin());
create policy "admins edit places" on public.places for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "read tags" on public.tags for select to anon, authenticated using (true);

create policy "read badges of published places" on public.place_tags for select to anon, authenticated
  using (exists (select 1 from public.places p where p.id = place_id and p.status = 'published')
    or public.is_admin());
create policy "admins manage badges" on public.place_tags for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "admins read reviews" on public.reviews for select to authenticated
  using (public.is_admin());
create policy "admins delete reviews" on public.reviews for delete to authenticated
  using (public.is_admin());
create policy "admins read review tags" on public.review_tags for select to authenticated
  using (public.is_admin());

-- Some setups (the local stack, older cloud projects) grant visitors everything on new tables.
-- Take it all back, now and for later migrations, so only the grants below apply everywhere.
revoke all on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;

grant select on public.brands, public.places, public.tags, public.place_tags to anon, authenticated;
grant insert, update on public.brands, public.places to authenticated;
grant insert, delete on public.place_tags to authenticated;
grant select, delete on public.reviews to authenticated;
grant select on public.review_tags, public.admins to authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;
grant execute on function public.is_admin() to anon, authenticated, service_role;
