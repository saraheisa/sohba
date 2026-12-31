# Sohba

Arabic community resource page built with the Next.js App Router.

## Requirements

- Node.js 20.9 or newer
- npm

## Development

```sh
npm install
cp .env.example .env.local
npm run dev
```

Fill `.env.local` with VAPID keys (`npx web-push generate-vapid-keys`) and `NOTIFY_ADMIN_PASSWORD`.

Run `npm run lint`, `npm run typecheck`, and `npm run build` before deployment.

## Deploying (Render)

`render.yaml` is a Render Blueprint: Dashboard → New → Blueprint → this repo. It creates a Node **Web Service**; push reminders cannot run on a Static Site. The site lives at `joinsohba.com`; keep the `sohba.onrender.com` subdomain enabled too. The comments in `render.yaml` list every setting; the short version:

- **VAPID keys** (`npx web-push generate-vapid-keys`): set once, never rotate casually. `VAPID_SUBJECT` must be `https:` or a real `mailto:`, never `localhost` (Apple rejects it).
- **Storage**: Render wipes the disk on deploy. Free plan → Upstash Redis (`UPSTASH_REDIS_REST_URL` / `_TOKEN`). Stage and production can share one database if `PUSH_KEY_PREFIX` differs: stage leaves it unset, `render.yaml` sets production's. Starter plan → a disk plus `PUSH_DATA_DIR`. Locally, `.data/push-store.json` is used.
- **Cron**: free instances sleep, so an external cron must call `GET /api/notify/tick` every minute with `Authorization: Bearer $CRON_SECRET`. Each reminder is sent once however often it is called.
- **Check**: open `/lantern` → «نبض المكان» should show keys «تمام», the right storage, and the scheduler «صاحي». Send a test from «طاولة التجارب»; it reaches only that device.
- **Address**: `SITE_URL` is where the site lives. `OLD_SITE_HOSTS` and `SITE_MOVE` run the move from `sohba.onrender.com` to `joinsohba.com` without losing subscribers: read [docs/moving-address.md](docs/moving-address.md) before touching them.

iPhone notifications work after adding the site to the Home Screen.

The hidden admin room is `/lantern` (or tap the closing line on the home page five times). «كلام التذكير» there edits the three reminders of each majlis; the text is stored with the push data (`templates:<slug>`), and the defaults are in `lib/push/templates.ts`.

## خواطر (Quran reflections)

Members write a khatera on one or more ayat, with their name or as «إحدى الصُحبة», react with «وصلتني», share links, and listen to today's ayah. Admins set today's ayah in `/lantern`; the reciter and reports are in `/sijill`.

- Code: `modules/khawater` (domain → application → infrastructure → ui). See `docs/adr/` for why it's shaped this way.
- Pages: `/khawater` (swipe deck), `/khawater/new`, `/k/<id>` (one khatera), `/khawater/ayah/<surah:ayah>`, `/khawater/notifications`. The home page shows a خواطر card with today's ayah.
- Locally nothing extra is needed: without `DATABASE_URL` data stays in memory, ayat come from AlQuran Cloud, and Turnstile is skipped.
- In production خواطر stays hidden until `DATABASE_URL` is set. The other settings are in `.env.example` and `render.yaml`.
- `/sijill` is a second secret page, behind its own `SIJILL_PASSWORD`: «القارئ», «البلاغات», and who posted each khatera and who reported it, with the device (browser and system) and IP address. It reads the `trail` table, which only the server can open.
- Database: `npm run db:generate` after changing `modules/khawater/infrastructure/db/schema.ts`, `npm run db:migrate` to apply to `DATABASE_URL`. CI applies migrations on pushes to `stage` and `main` when the GitHub environment has a `DATABASE_URL` secret.
- Tests: `npm test` (Vitest, no network or database). With `TEST_DATABASE_URL` pointing at a throwaway Postgres, the repository tests also run against it (CI does this).

## Project structure

- `app/` contains the route, document metadata, and global styles.
- `components/` contains reusable resource and local-time UI.
- `data/resources.ts` is the single source of truth for community links.
- `lib/schedule.ts` converts Cairo meeting times to the visitor's local time.
- `lib/push/` sends majlis reminders at 8:00 Cairo, 30 minutes before, and 1 minute before; `lib/admin/` guards the `/lantern` admin API.
- `public/` contains the logo, social preview, icon, sitemap, robots file, and service worker.
- `modules/khawater/` is the خواطر feature; `drizzle/` holds its SQL migrations.
