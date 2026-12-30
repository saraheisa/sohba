import { describe, expect, it } from "vitest";
import { khawaterEnabled, readConfig } from "./config";

describe("settings", () => {
  it("runs locally with every key empty, as in .env.example", () => {
    const config = readConfig({ NODE_ENV: "development", DATABASE_URL: "", APP_ENV: "", QF_ENV: "production" });
    expect(config.databaseUrl).toBeNull();
    expect(khawaterEnabled(config)).toBe(true);
  });

  it("ignores a wrong value instead of failing", () => {
    const config = readConfig({ NODE_ENV: "development", APP_ENV: "local", GUEST_COOKIE_SECRET: "short", QF_ENV: "test" });
    expect(config.appEnv).toBe("development");
    expect(config.quranFoundation).toBeNull();
  });

  it("stays off in production without a database", () => {
    expect(khawaterEnabled(readConfig({ NODE_ENV: "production" }))).toBe(false);
    expect(khawaterEnabled(readConfig({ NODE_ENV: "production", DATABASE_URL: "postgres://u:p@db.test:5432/x" }))).toBe(true);
  });
});
