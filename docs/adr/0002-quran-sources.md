# 2. Quran Foundation first, AlQuran Cloud as fallback

Date: 2026-12-25 · Status: accepted

## Decision

- Ayat and recitation come from the Quran Foundation Content API v4 (OAuth2 client credentials).
- `FallbackQuranGateway` serves AlQuran Cloud when Quran Foundation errors or takes more than 2 s, and writes it to the lantern logbook (at most once per 10 minutes).
- `CachedQuranGateway` keeps verses for 6 days (Quran Foundation's terms allow up to a week), in Upstash behind a one-hour memory layer.
- Only verse keys are stored in the database. Text is shown exactly as the provider returns it, with `translate="no"`, and each page credits the provider and the reciter.
- Reciters are a fixed list in `domain/reciters.ts`, each mapped to a Quran Foundation recitation id and an AlQuran Cloud edition, so the fallback keeps the same voice.
- Word search uses AlQuran Cloud, since Quran Foundation's search needs separate approval.

## To check on stage

The adapters follow each provider's documented response shapes; they were not tested against the live APIs. On stage, confirm the recitation ids in `domain/reciters.ts`, the `audio.url` format, and that AlQuran Cloud's 128 kbps folder exists for every listed edition.
