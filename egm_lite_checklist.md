# MVP checklist: São Paulo coffee map

**MVP:** a mobile map of the cafés, filter chips, a place sheet, tap-only reviews, and an admin page to
fix places, set badges and delete reviews. All UI text in Brazilian Portuguese.
Source: [draft](docs/plan.md), [options](egm_lite_alternatives.md) (option B).

"Shows map" means `../music-venues-map`. Copy the named files and adapt them; do not copy the repo.

## Priorities

A working, extensible system comes before content. Empty badges, few reviews and places without
coordinates are fine at launch; the owner fills them in over time. Data is stored so later features
(ranking, similar places, open search) can use it without rework:

- tags are rows, so adding one needs no code change;
- every review is kept as it was sent, and totals are computed from the rows;
- each place has a stable `slug` and can have a `neighborhood`;
- schema changes go through migrations, and pages read places through `src/lib/places.ts` only.

## Rules that apply to every task

- Test first for logic and database rules. You check the screens on your phone; no browser tests.
- Exact dependency versions, matching the [shows map](../music-venues-map/package.json) where shared.
- Read the Next.js guide in `node_modules/next/dist/docs/` before writing Next code.
- Every new table and function gets explicit grants in its migration.

## One tag list (chips, reviews and badges)

`Bom matcha`, `Chai da casa`, `Latte`, `Cappuccino`, `Coado`, `Doces`, `Preço bom`, `Wifi`,
`Tomadas`, `Refil de café`, `Lugar tranquilo`, `Arquitetura bonita`, `Baristas amigáveis`.

## Tasks

### 0. Draft and setup

- [x] Update [docs/plan.md](docs/plan.md): MVP scope, the single tag list, the badge rule, the
  privacy change (see task 2), the 108 locations, and the wording "O que você gostou?" and
  `Baristas amigáveis`.
- [x] `git init`, `.gitignore` (env files), `package.json`, TypeScript, Tailwind, ESLint, Vitest,
  [next.config.ts](next.config.ts) with the security headers from the
  [shows map](../music-venues-map/next.config.ts), plus its `cacheComponents` and `cacheLife.daily`.
- [x] `supabase init`, `.npmrc` with exact versions, scripts `dev`, `build`, `start`, `lint`,
  `test`, `test:db`, `typecheck` and `db:types`, `vitest.config.ts` from the shows map, and [vitest.db.config.ts](vitest.db.config.ts) with `tests/db/global-setup.ts`,
  `helpers.ts` and `server-only-stub.ts` copied from the shows map.

### 1. Database

- [x] [supabase/migrations/20261222000001_schema.sql](supabase/migrations/20261222000001_schema.sql): `brands` (unique
  name, franchise), `places` (brand, unit, `instagram`, nullable address, lat, lng and Maps link,
  status `published`, `draft` or `closed`, unique nullable `import_key`, unique `slug`,
  nullable `neighborhood`, `created_at`, `updated_at`), `tags` (slug, label,
  order), `place_tags` (badges set by hand), `reviews`, `review_tags` (liked or could improve),
  `submission_log`, `admins`, `dev_settings`. Row security on all of them.
- [x] Same file: insert the 13 tags with fixed slugs, used by chips, validation and admin. A place
  cannot be `published` without address, lat and lng.
- [x] Same file: the public can read published places, brands, `place_tags` and tags, and cannot read
  `reviews` or `submission_log`. Index `reviews(place_id)`.
- [x] Same file: `is_admin()` as in the
  [shows map](../music-venues-map/supabase/migrations/20261127000004_review_fixes.sql) (allowed
  email and Google sign-in; `dev_settings` relaxes this in local seed only). Admin policies and
  grants to `authenticated`: read and write brands, places and `place_tags`; read and delete reviews
  and their tags (deleting a review deletes its tags). Server role gets the grants the import, cron
  and tests need.
- [x] [scripts/import-cafes.ts](scripts/import-cafes.ts), with `scripts/env.ts` from the shows map:
  load [the list](data/cafes-seed.csv). `import_key` is `marca|unidade` from the file, and the script
  stops if two rows share it. Existing keys and brands are skipped, so a rerun overwrites no admin
  edit. Rows without coordinates or address become `draft` and are printed. Each place gets a `slug` from brand and unit, made unique.
- [x] [data/cafes-seed.csv](data/cafes-seed.csv): blank Waku Waku's lat and lng (the pin is about
  14 km off), so it imports as `draft`.
- [x] The import stores no generated Maps search link; only hand-pasted links are kept.
- [x] Copy `src/lib/supabase` and `src/lib/revalidate.ts` (without its sitemap line) from the shows
  map, and generate `src/lib/db/types.ts` with `npm run db:types`.

### Coordinates (as in the shows map)

- [x] [src/lib/geo.ts](src/lib/geo.ts): copy only `parseCoordinates` from the
  [shows map](../music-venues-map/src/lib/geo.ts) ("lat, lng" as Google Maps copies it, rejected
  outside Brazil), with its tests. The illustrated-map projection is not needed.
- [x] [scripts/place-cafes.ts](scripts/place-cafes.ts) and
  [data/cafe-locations.json](data/cafe-locations.json): set address, neighborhood and coordinates in
  bulk by `slug`, publishing nothing by itself. Unknown slugs are printed.

### 2. Reviews

- [x] [supabase/migrations/20261222000002_reviews.sql](supabase/migrations/20261222000002_reviews.sql):
  `save_review(p_place uuid, p_place_hash text, p_net_hash text, p_liked text[], p_improve text[])`
  returns `ok`, `duplicate`, `rate_limited` or `invalid`, in one transaction:
  - `revoke execute` from `public`, `anon` and `authenticated`; grant only to `service_role`;
  - `pg_advisory_xact_lock` on the network hash, then at most 10 saved reviews per network per hour;
  - unique index on place, place hash and São Paulo day;
  - published places and known tags only; 1 to 5 liked, 0 to 5 to improve, no repeats, none in both;
  - deletes `submission_log` rows older than 24 h.
- [x] Same migration: `place_badges()`, `security definer`, `set search_path = ''`, returns one row per
  published place: `badges`, `improve` and the liked count per tag. Executable by `anon`,
  `authenticated` and `service_role`. Badge rule: a tag shows when set by hand, or when picked by reviews with at
  least 3 different place hashes and 3 different days. "Pode melhorar" uses the same threshold.
- [x] Privacy: both hashes are HMAC-SHA256 made on the server with `REVIEW_HASH_SECRET`. The review
  keeps the network-plus-place hash. `submission_log(net_hash, created_at)` holds no place or review
  id and is deleted after 24 h (48 h at most if only the daily cron runs).
- [x] [src/app/review/actions.ts](src/app/review/actions.ts): validate with `zod` (same tag limits),
  check Turnstile ([copy](../music-venues-map/src/lib/submissions/turnstile.ts), adding a 5 s
  timeout), call `save_review` with the server key, then expire the cache. Network means the IPv4
  address or the IPv6 /64.
- [x] [src/components/ReviewForm.tsx](src/components/ReviewForm.tsx): "O que você gostou?" and the
  optional "O que pode melhorar?" chips; Turnstile widget with `NEXT_PUBLIC_TURNSTILE_SITE_KEY`,
  reset after every submit; a message for each reply and for a blocked or failed widget.
- [x] [src/app/privacidade/page.tsx](src/app/privacidade/page.tsx): what is kept and for how long.

### 3. Map

- [x] [src/lib/places.ts](src/lib/places.ts): cached read (tag `content`) of published places with badges;
  filtering requires all selected chips. Chips and labels come from the `tags` table.
- [x] [src/components/CafeMap.tsx](src/components/CafeMap.tsx): MapLibre with OpenFreeMap tiles,
  clustering, location button, attribution. Loaded separately from the first page.
- [x] [src/components/FilterChips.tsx](src/components/FilterChips.tsx): one scrollable row. With no
  match, say so and offer to remove the last chip.
- [x] [src/components/PlaceSheet.tsx](src/components/PlaceSheet.tsx), on the
  [drawer](../music-venues-map/src/components/ui/drawer.tsx) (needs `vaul`, `cn`, `tw-animate-css`
  and the theme colors it uses): name, address, badges, "pode
  melhorar", Maps and Instagram links, other branches, "Avaliar". `?cafe=<slug>` opens it. With no
  pasted Maps link, build a search link from name and address.
- [x] [src/app/page.tsx](src/app/page.tsx): map, chips and sheet together, checked at 360×640.
  Show a plain list of places if the map throws on start or its style has not loaded in 10 s.

### 4. Admin

- [x] Google login for the admin page only (visitors never sign in; only emails in `admins` get in),
  copied from the shows map: [admin check](../music-venues-map/src/lib/auth/admin.ts),
  [Supabase clients](../music-venues-map/src/lib/supabase), [proxy](../music-venues-map/src/proxy.ts),
  [callback](../music-venues-map/src/app/auth/callback/route.ts), `src/lib/auth/safe-next.ts`,
  `src/components/admin/GoogleLoginButton.tsx`, login and no-access pages.
- [x] [src/app/admin/page.tsx](src/app/admin/page.tsx): list and search places, drafts first; add,
  edit, publish or close one. The form picks or creates the brand (name, franchise) and sets unit,
  neighborhood, address, Instagram, Maps link and one "coordenadas" field pasted from Google Maps.
- [x] Same page: a "sem coordenadas" list of places off the map, also findable by typing that in the
  search. Publishing without coordinates is refused with that reason.
- [x] Same page: tap to set badges; list the latest 50 reviews, filterable by place, and delete them. Every action starts with
  the admin check and, after a change, expires the cache.

### 5. Launch

- [x] [src/app/api/cron/route.ts](src/app/api/cron/route.ts) and [vercel.json](vercel.json): a daily
  secret-protected query that also deletes old log rows, expires the cache and queries the database.
- [x] [deploy.sh](deploy.sh) from the [shows map](../music-venues-map/deploy.sh), without its venue
  step and with this project's messages, and
  [README.md](README.md) with the setup steps.
- [ ] **You:** create the Supabase project, Turnstile keys, Google login (admin only) and Vercel project, and put
  the secrets in the env files. Local database work also needs Docker running.
- [ ] **You:** create the GitHub repository and remote, run `npx supabase link`, connect Vercel to
  the repository, and after the first `db push` add your email to `admins` and run
  `ENV_FILE=.env.prod npx tsx scripts/import-cafes.ts`. Push `main` by hand once before the first
  `./deploy.sh`. After the import, call `/api/cron` with `CRON_SECRET` to refresh the cache.
- [ ] **You (any time, not blocking launch):** add coordinates, tags and reviews; check addresses.

### Round three fixes

- [x] One slug helper (ASCII, `-2`, `-3` on collision) for import and admin add; an edit never changes a slug.
- [x] `place-cafes.ts`: entries `{slug: {address?, neighborhood?, coordenadas?}}`; fills only empty fields
  unless `--overwrite`; skips and prints invalid entries; then calls `/api/cron`. The import prints draft
  slugs and missing fields; the admin list shows the slug.
- [x] `reviews.place_id` and `review_tags.tag_id` are `on delete restrict`; no admin delete on places or
  brands. `tags` has `kind` (`item` or `lugar`) and `active`; chips and `save_review` use active tags.
  A trigger keeps `places.updated_at`.
- [x] `place_badges()` returns `(place_id, badges text[], improve text[], liked_counts jsonb)`; counts are
  distinct place hashes.
- [x] Reads of places and badges page with `.range()`.
- [x] Map: one clustered GeoJSON source, `setData` with filtered features.

## Exec notes (2026-12-22)

- Ran: 19 unit tests, type check, lint, and a full `next build --webpack` against a stand-in database.
  The sandbox blocked the default bundler; `git init` was run by the owner.
- Not run: `npm run test:db` (Docker is off), so `tests/db/` has never executed. The two migrations were
  checked once with a temporary in-memory Postgres (not part of the project).
- Not checked: anything in a browser, including the 360×640 layout.
- Differences from the plan: `src/lib/db/types.ts` and `supabase/config.toml` are written by hand; the
  sheet uses `vaul` directly (no `cn`, `tw-animate-css` or shadcn theme); `scripts/copy-map-worker.mjs`
  was added because MapLibre 6 cannot find its worker once bundled.

## Review baseline

Not a Git repository before this work. Files that existed: `docs/plan.md`, `data/cafes-seed.csv`,
`egm_lite_alternatives.md`, this file. The repository was created after the work, so there is no starting commit; originals of the first two were copied to the session's temporary folder.

## Tests

- [ ] `npm run test:db`, `tests/db/reviews.test.ts`: second review same day is `duplicate`; 11th in
  an hour is `rate_limited`, also in parallel; tag limits give `invalid`. Badge cases insert backdated
  rows with the server role: one network or one day gives no badge, 3 on 3 days do.
- [ ] `tests/db/rls.test.ts`: visitors and signed-in non-admins cannot execute `save_review`, read
  reviews or the log, or write places; an admin can; an incomplete place cannot be published.
- [x] `npm test`, `tests/unit/`: filtering, review validation, IPv6 /64 grouping, CSV mapping.
  `tests/db/import.test.ts`: a rerun adds nothing and keeps an edited address.
- [x] `tests/unit/review-action.test.ts`, Turnstile and database mocked: a failed or timed-out check
  never calls `save_review`; a database error returns `error`, shown with its own message.
- [ ] By hand on your phone: map, chips, sheet, one real review, admin delete, list fallback.

## Left out of the MVP

Photos, Tô com sorte, Agora, visitor suggestions and corrections, merging, duplicate matching, open
search, prices and menus, similar places, listing franchises after local places. When Agora arrives,
it shows no complaints.

## Risks

- `[⚠️ UNVERIFIED]` Which request header holds the visitor's real address on Vercel. Check Vercel's
  documentation before task 2; the limits depend on it.
- `[⚠️ UNVERIFIED]` A daily query stops a free Supabase project from pausing. Check Supabase's
  current policy before launch.
- `[⏳ ACK]` OpenFreeMap works for this map and has no paid uptime promise here. Test on the phone in
  task 3.
- `[⏳ ACK]` MapLibre's size is unmeasured. Read the build output in task 3.
- `[⏳ ACK]` Someone who changes network over several days can still make a badge. Admin delete is the
  remedy.

---

### 🔍 Assumption Lifecycle Legend:

- `[⚠️ UNVERIFIED]`: Siloed external contract. Requires indisputable evidence to verify.
- `[⏳ ACK]`: Acknowledged assumption. Factual evidence unavailable; risk accepted and opaque-box
  empirical test strictly scheduled.
