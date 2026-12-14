# Sohba

Arabic community resource page built with the Next.js App Router.

## Requirements

- Node.js 20.9 or newer
- npm

## Development

```sh
npm install
npm run dev
```

Run `npm run lint`, `npm run typecheck`, and `npm run build` before deployment.

## Project structure

- `app/` contains the route, document metadata, and global styles.
- `components/` contains reusable resource and local-time UI.
- `data/resources.ts` is the single source of truth for community links.
- `lib/schedule.ts` converts Cairo meeting times to the visitor's local time.
- `public/` contains the logo, social preview, icon, sitemap, and robots file.
