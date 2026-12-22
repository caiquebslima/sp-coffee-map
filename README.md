# Bora um Café?

Map of São Paulo coffee places with filters, tap-only reviews and an admin page.
Draft and scope: [docs/plan.md](docs/plan.md).

## Run locally

Needs Node 24 and Docker.

```bash
npm install
npx supabase start
cp .env.example .env.local   # fill from `npx supabase status`
npm run db:reset
npm run db:types
npm run import:cafes
npm run dev
```

For Turnstile locally, use Cloudflare's test keys: site key `1x00000000000000000000AA`, secret
`1x0000000000000000000000000000000AA`. Checks: `npm run lint`, `npm run typecheck`, `npm test`,
`npm run test:db`.

## Put it online (once)

Step by step, with every command: [DEPLOY.md](DEPLOY.md).

1. Create a Supabase project, a Turnstile widget, and a GitHub repository.
2. In Supabase, enable Google sign-in and add `https://<site>/auth/callback**` to the redirect URLs.
3. `npx supabase login`, `npx supabase link --project-ref <ref>`, `npx supabase db push --remote`.
4. In the SQL editor: `insert into admins (email) values ('you@example.com');` (lowercase).
5. Connect the repository to Vercel and set every variable of `.env.example` there.
6. Put the same values in `.env.prod`, then `ENV_FILE=.env.prod npx tsx scripts/import-cafes.ts`.
7. Push `main` by hand the first time. Later releases: `./deploy.sh`.

## Adding places and coordinates

- **One at a time:** `/admin`. "Sem coordenadas" lists what is missing. In Google Maps, right-click
  the place and click the numbers to copy them.
- **Many at once:** write `data/cafe-locations.json`, keyed by the slug shown in the admin list:

  ```json
  { "brim": { "coordenadas": "-23.5458, -46.6433", "neighborhood": "República" } }
  ```

  Then `ENV_FILE=.env.prod npx tsx scripts/place-cafes.ts`. It fills only empty fields
  (`--overwrite` replaces them) and publishes nothing: publish in `/admin`.
