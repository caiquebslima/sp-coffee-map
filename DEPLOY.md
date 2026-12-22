# Putting "Bora um Café?" online

Run every command from the project folder. Replace anything in `<angle brackets>`.

## 1. Check it locally

Docker must be running.

```bash
npx supabase start
```

```bash
npx supabase migration up
```

```bash
npm run lint && npm run typecheck && npm test
```

**The next command erases your local cafés, reviews, suggestions, typed items and admins.**

```bash
npm run test:db
```

Load the cafés again:

```bash
npm run import:cafes
```

```bash
npm run db:types
```

```bash
npm run dev
```

Open http://localhost:3000 and click through it.

## 2. Commit and send to GitHub

```bash
git add -A && git status
```

Check that no `.env` file other than `.env.example` is listed. Commit before creating the repository, because only committed work is sent:

```bash
git commit -m "feat: lists, sharing, suggestions and new filter bar"
```

This creates the repository on GitHub, adds it as `origin` and pushes. It uses the [GitHub CLI](https://cli.github.com):

```bash
gh repo create sp-coffee-map --public --source=. --push
```

`--public` lets anyone read the code, café list and planning notes (your `.env` files are not sent). Use `--private` to keep them to yourself. Vercel works with either.

If `gh` says you are not signed in, run this and repeat the command above:

```bash
gh auth login
```

## 3. Supabase (database)

1. Go to https://supabase.com/dashboard/new. Choose the **South America (São Paulo)** region and save the database password.
2. Note the **project ref**: the code in the dashboard address, `/project/<ref>`.
3. In **Project Settings → API Keys**, copy the project URL, the **publishable** key (`sb_publishable_…`, the old `anon`) and the **secret** key (`sb_secret_…`, the old `service_role`). Never put the secret key in a `NEXT_PUBLIC_` variable: those are visible to every visitor.
4. Run these. The last one asks before changing anything.

```bash
npx supabase login
```

```bash
npx supabase link --project-ref <ref>
```

```bash
npx supabase db push --remote
```

5. In the **SQL Editor**, make yourself admin (email in lowercase, the Google account you will use):

```sql
insert into admins (email) values ('<you@gmail.com>');
```

## 4. Cloudflare Turnstile (robot check)

1. Go to https://dash.cloudflare.com → **Turnstile** → **Add widget**.
2. Hostname: the address you expect from Vercel, such as `<project>.vercel.app`. Mode: **Managed**.
3. Copy the **site key** and **secret key**.

## 5. Vercel (hosting)

1. Make two secrets. Run this twice and keep both results:

```bash
openssl rand -hex 32
```

2. Go to https://vercel.com/new and import the GitHub repository.
3. Before deploying, add these **Environment Variables**:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | project URL from step 3 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | publishable key (`sb_publishable_…`) |
| `SUPABASE_SERVICE_ROLE_KEY` | secret key (`sb_secret_…`) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Turnstile site key |
| `TURNSTILE_SECRET_KEY` | Turnstile secret key |
| `REVIEW_HASH_SECRET` | first secret |
| `CRON_SECRET` | second secret |
| `SITE_URL` | `https://<project>.vercel.app` |
| `NEXT_PUBLIC_CONTACT_EMAIL` | address shown on `/privacidade` for removal and data requests (redeploy after changing) |

4. Click **Deploy**. If the final address differs from what you guessed, update `SITE_URL` and the Turnstile hostname, then redeploy.

## 6. Google sign-in (for `/admin`)

1. Go to https://console.cloud.google.com and create a project.
2. Open **Google Auth Platform**. Fill in the app name and your email, audience **External**, and add yourself under **Test users**.
3. **Clients → Create client → Web application**. Under **Authorized redirect URIs** add:

```text
https://<ref>.supabase.co/auth/v1/callback
```

4. Copy the client ID and secret.
5. In Supabase: **Authentication → Sign In / Providers → Google**. Enable it and paste both.
6. In Supabase: **Authentication → URL Configuration**:
   - Site URL: `https://<project>.vercel.app`
   - Redirect URLs: `https://<project>.vercel.app/auth/callback**`

## 7. Load the cafés online

Create `.env.prod` in the project folder with the same names and values as the table in step 5. Git ignores it. Then:

```bash
ENV_FILE=.env.prod npx tsx scripts/import-cafes.ts
```

It prints the database it writes to. Check that it is the `supabase.co` one, and that it ends with "Site atualizado."

## 8. Check the live site on your phone

- [ ] The map loads and the pins show
- [ ] Filters open and close
- [ ] A café card opens with its pin visible
- [ ] Share and copy buttons work
- [ ] "Chamar amigo" creates a link and it opens on another device
- [ ] A review goes through
- [ ] A café suggestion shows up in `/admin`
- [ ] "Mostrar onde estou" works
- [ ] A shared link shows its preview in WhatsApp

## Analytics (PostHog)

1. Create a free project at https://posthog.com and pick the **US** or **EU** region.
2. In **Settings → Project**, turn on **Discard client IP data**.
3. In Vercel, add these as **Config** (the key is public) and redeploy:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_POSTHOG_KEY` | the project token, `phc_…` |
| `NEXT_PUBLIC_POSTHOG_HOST` | only for EU: `https://eu.i.posthog.com` |

Without the key nothing is sent, so leave it out of `.env.local` to keep your own testing out of the numbers.

Events: `cafe_opened`, `filter_used`, `review_sent`, `link_shared`, `cafe_suggested`, plus page views. A banner asks about cookies on the first visit (only when the key is set). Those who accept are recognised when they return; those who refuse are still counted, but each visit looks new.

## Later releases

Commit your changes, then:

```bash
./deploy.sh --dry-run
```

```bash
./deploy.sh
```
