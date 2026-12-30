import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import type { Database } from "./drizzle-repositories";
import * as schema from "./schema";

const holder = globalThis as { sohbaDb?: Database };

/**
 * One small pool per server process. Supabase's pooler runs in transaction mode, which
 * doesn't support prepared statements, so they're turned off.
 */
export function database(url: string): Database {
  if (!holder.sohbaDb) {
    const client = postgres(url, { prepare: false, max: 5, idle_timeout: 20, connect_timeout: 10 });
    holder.sohbaDb = drizzle(client, { schema });
  }
  return holder.sohbaDb;
}
