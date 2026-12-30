import { defineConfig } from "drizzle-kit";

/**
 * `npm run db:generate` writes SQL migrations from the schema into ./drizzle.
 * `npm run db:migrate` applies them to DATABASE_URL (stage or production).
 */
export default defineConfig({
  dialect: "postgresql",
  schema: "./modules/khawater/infrastructure/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
  strict: true,
});
