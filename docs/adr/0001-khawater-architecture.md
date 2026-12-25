# 1. خواطر as a layered module inside the Sohba app

Date: 2026-12-25 · Status: accepted

## Context

Sohba is one Next.js app on Render's free plan with web push and the `/lantern` admin.
خواطر adds members' reflections on ayat, today's ayah with recitation, reactions, sharing and
reports. Login is postponed, but must be addable later without reworking data or screens.

## Decision

- One module, `modules/khawater`, with four layers. Code depends only inward:
  - `domain/`: entities and rules (ranges, body and name rules, Cairo days, reciters, surah table). No framework imports.
  - `application/`: use cases and the ports they need (`ports/repositories.ts`, `ports/services.ts`).
  - `infrastructure/`: adapters (Drizzle/Postgres, in-memory store, Quran Foundation, AlQuran Cloud, cache, Upstash rate limits, guest cookie, Turnstile, web push outbox).
  - `interface/` and `ui/`: thin route-handler helpers and React components. Routes live in `app/`.
- `container.ts` is the only place that picks adapters, from environment variables.
- Identity is a port. Today `GuestCookieIdentity`; later a magic-link adapter plus a one-time merge of the guest author (`authors.merged_into`).
- The module sits at the repo root (`modules/`) next to `lib/` and `components/`, rather than `src/modules` as the plan said, because the app has no `src/` folder and Next.js would ignore a `src/app` beside the root `app/`.

## Consequences

- Each outside service can change by writing one adapter. Use cases are tested with in-memory adapters, without network or database.
- Local development needs no accounts: memory store, AlQuran Cloud, no Turnstile.
- Production refuses to run خواطر without `DATABASE_URL`, so nothing is ever kept only in memory there.
