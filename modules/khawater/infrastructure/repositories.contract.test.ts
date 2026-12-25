import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type {
  AuthorRepository,
  DailyAyahRepository,
  KhateraRepository,
  SettingsRepository,
  TrailRepository,
} from "../application/ports/repositories";
import type { KhateraStatus } from "../domain/khatera";
import { MemoryKhawaterStore } from "./memory/memory-store";

/**
 * The same scenarios against every repository implementation, so the in-memory store used
 * by tests and local development behaves like Postgres. The Drizzle run needs a disposable
 * database: TEST_DATABASE_URL=postgres://… npm test (it empties the خواطر tables).
 */
interface Repos {
  khawater: KhateraRepository;
  authors: AuthorRepository;
  dailyAyat: DailyAyahRepository;
  settings: SettingsRepository;
  trail: TrailRepository;
  reset(): Promise<void>;
  close(): Promise<void>;
}

async function memoryRepos(): Promise<Repos> {
  let store = new MemoryKhawaterStore();
  const repos = {} as Repos;
  const bind = () => {
    repos.khawater = store;
    repos.authors = store.authorRepository;
    repos.dailyAyat = store.dailyAyahRepository;
    repos.settings = store.settingsRepository;
    repos.trail = store.trailRepository;
  };
  bind();
  repos.reset = async () => {
    store = new MemoryKhawaterStore();
    bind();
  };
  repos.close = async () => undefined;
  return repos;
}

async function drizzleRepos(url: string): Promise<Repos> {
  const { default: postgres } = await import("postgres");
  const { drizzle } = await import("drizzle-orm/postgres-js");
  const schema = await import("./db/schema");
  const repositories = await import("./db/drizzle-repositories");
  const client = postgres(url, { prepare: false, max: 2, onnotice: () => undefined });
  const db = drizzle(client, { schema });
  return {
    khawater: new repositories.DrizzleKhateraRepository(db),
    authors: new repositories.DrizzleAuthorRepository(db),
    dailyAyat: new repositories.DrizzleDailyAyahRepository(db),
    settings: new repositories.DrizzleSettingsRepository(db),
    trail: new repositories.DrizzleTrailRepository(db),
    reset: async () => {
      await client`truncate authors, khawater, khatera_ranges, loves, shares, reports, trail, daily_ayat, app_settings cascade`;
    },
    close: async () => {
      await client.end();
    },
  };
}

const targets: [string, () => Promise<Repos>][] = [["memory", memoryRepos]];
if (process.env.TEST_DATABASE_URL) targets.push(["postgres", () => drizzleRepos(process.env.TEST_DATABASE_URL!)]);

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe.each(targets)("repositories (%s)", (_, make) => {
  let repos: Repos;
  let serial = 0;

  beforeEach(async () => {
    repos ??= await make();
    await repos.reset();
  });

  afterAll(async () => {
    await repos?.close();
  });

  async function author() {
    serial += 1;
    return repos.authors.create({ kind: "guest", displayName: null, deviceTokenHash: `hash-${serial}-${Date.now()}` });
  }

  async function khatera(authorId: string, surah = 94, from = 5, to = 6, status: KhateraStatus = "published") {
    serial += 1;
    const created = await repos.khawater.create({
      shortId: `Ab${String(serial).padStart(6, "0")}`,
      authorId,
      authorName: serial % 2 ? "مريم" : null,
      body: "خاطرة جميلة عن الآية دي",
      ranges: [{ surah, from, to }],
      status,
    });
    await wait(3); // distinct created_at for ordering
    return created;
  }

  it("stores and finds authors", async () => {
    const created = await author();
    await repos.authors.setDisplayName(created.id, "سارة");
    expect((await repos.authors.findById(created.id))?.displayName).toBe("سارة");
    const found = await repos.authors.findByDeviceTokenHash(`hash-${serial}-x`);
    expect(found).toBeNull();
  });

  it("creates, finds and updates khawater with their ranges", async () => {
    const me = await author();
    const created = await khatera(me.id);
    expect(created.ranges).toEqual([{ surah: 94, from: 5, to: 6 }]);
    expect((await repos.khawater.findByShortId(created.shortId))?.id).toBe(created.id);

    const updated = await repos.khawater.update(created.id, {
      body: "كلام جديد عن الآية",
      ranges: [{ surah: 2, from: 255, to: 255 }, { surah: 2, from: 257, to: 257 }],
      authorName: null,
    });
    expect(updated?.ranges).toEqual([{ surah: 2, from: 255, to: 255 }, { surah: 2, from: 257, to: 257 }]);
    expect(updated?.authorName).toBeNull();
    expect(await repos.khawater.update("00000000-0000-0000-0000-000000000000", { body: "x".repeat(20) })).toBeNull();
  });

  it("pages the feed without gaps or repeats, by date and by loves", async () => {
    const me = await author();
    const ids: string[] = [];
    for (let i = 0; i < 5; i += 1) ids.push((await khatera(me.id)).id);
    await khatera(me.id, 94, 5, 6, "hidden");

    const seen: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await repos.khawater.feed({ sort: "latest", limit: 2, cursor });
      seen.push(...page.items.map((item) => item.id));
      cursor = page.nextCursor ?? undefined;
    } while (cursor);
    expect(seen).toEqual([...ids].reverse());

    await repos.khawater.addLoves(ids[1]!, me.id, 4);
    await repos.khawater.addLoves(ids[3]!, me.id, 9);
    const loved: string[] = [];
    cursor = undefined;
    do {
      const page = await repos.khawater.feed({ sort: "loved", limit: 2, cursor });
      loved.push(...page.items.map((item) => item.id));
      cursor = page.nextCursor ?? undefined;
    } while (cursor);
    expect(loved.slice(0, 2)).toEqual([ids[3], ids[1]]);
    expect(new Set(loved).size).toBe(5);
  });

  it("finds the newer and older published neighbours", async () => {
    const me = await author();
    const first = await khatera(me.id);
    await khatera(me.id, 94, 5, 6, "hidden");
    const middle = await khatera(me.id);
    const last = await khatera(me.id);
    expect(await repos.khawater.neighbors(middle)).toEqual({ newer: last.shortId, older: first.shortId });
    expect(await repos.khawater.neighbors(last)).toEqual({ newer: null, older: middle.shortId });
    expect(await repos.khawater.neighbors(first)).toEqual({ newer: middle.shortId, older: null });
  });

  it("keeps «السجل» entries newest first", async () => {
    const me = await author();
    const item = await khatera(me.id);
    const base = { khateraId: item.id, shortId: item.shortId, label: "الشرح · ٥–٦", authorId: me.id, device: "Chrome · Android", ip: "10.0.0.1" };
    await repos.trail.add({ ...base, kind: "khatera", name: "مريم", reason: null });
    await wait(3);
    await repos.trail.add({ ...base, kind: "report", name: null, reason: "duplicate", authorId: null });
    const entries = await repos.trail.list(10);
    expect(entries.map((entry) => [entry.kind, entry.name, entry.reason, entry.authorId])).toEqual([
      ["report", null, "duplicate", null],
      ["khatera", "مريم", null, me.id],
    ]);
    expect(entries[0]!.createdAt).toBeInstanceOf(Date);
  });

  it("filters by ayah overlap", async () => {
    const me = await author();
    await khatera(me.id, 94, 5, 6);
    await khatera(me.id, 94, 6, 8);
    await khatera(me.id, 2, 255, 255);
    const today = await repos.khawater.feed({ sort: "latest", limit: 10, on: { surah: 94, from: 6, to: 6 } });
    expect(today.items).toHaveLength(2);
    const on = await repos.khawater.onAyah({ surah: 94, from: 7, to: 7 }, 10);
    expect(on.total).toBe(1);
  });

  it("counts loves per visitor and in total", async () => {
    const me = await author();
    const other = await author();
    const item = await khatera(me.id);
    expect(await repos.khawater.addLoves(item.id, other.id, 3)).toBe(3);
    expect(await repos.khawater.addLoves(item.id, other.id, 2)).toBe(5);
    expect(await repos.khawater.addLoves(item.id, me.id, 1)).toBe(6);
    expect((await repos.khawater.lovesBy(other.id, [item.id])).get(item.id)).toBe(5);
    expect(await repos.khawater.addLoves("00000000-0000-0000-0000-000000000000", me.id, 1)).toBeNull();
  });

  it("counts by author and since a time", async () => {
    const me = await author();
    const start = new Date(Date.now() - 1000);
    await khatera(me.id);
    await khatera(me.id, 94, 5, 6, "pending");
    expect(await repos.khawater.countByAuthor(me.id, ["published"])).toBe(1);
    expect(await repos.khawater.countByAuthor(me.id, ["published", "pending"])).toBe(2);
    expect(await repos.khawater.countPublishedSince(start)).toBe(1);
    expect((await repos.khawater.pending(10)).length).toBe(1);
  });

  it("groups open reports and resolves them", async () => {
    const me = await author();
    const item = await khatera(me.id);
    expect(await repos.khawater.addReport(item.id, me.id, "inappropriate")).toBe(1);
    expect(await repos.khawater.addReport(item.id, null, "inappropriate")).toBe(2);
    expect(await repos.khawater.addReport(item.id, null, "duplicate")).toBe(3);
    const open = await repos.khawater.openReports(10);
    expect(open).toHaveLength(1);
    expect(open[0]!.reasons).toEqual({ inappropriate: 2, duplicate: 1 });
    await repos.khawater.recordShare(item.id, "whatsapp");
    await repos.khawater.resolveReports(item.id);
    expect(await repos.khawater.openReports(10)).toHaveLength(0);
  });

  it("keeps today's ayah per day and settings", async () => {
    await repos.dailyAyat.upsert({ day: "2026-12-24", range: { surah: 94, from: 5, to: 6 }, reciterId: "husary", notify: true });
    await repos.dailyAyat.upsert({ day: "2026-12-26", range: { surah: 2, from: 255, to: 255 }, reciterId: "alafasy", notify: false });
    expect((await repos.dailyAyat.latestOnOrBefore("2026-12-25"))?.day).toBe("2026-12-24");
    await repos.dailyAyat.upsert({ day: "2026-12-24", range: { surah: 13, from: 28, to: 28 }, reciterId: "husary", notify: false });
    expect((await repos.dailyAyat.get("2026-12-24"))?.range).toEqual({ surah: 13, from: 28, to: 28 });
    expect((await repos.dailyAyat.between("2026-12-20", "2026-12-31")).map((item) => item.day)).toEqual(["2026-12-24", "2026-12-26"]);
    await repos.dailyAyat.remove("2026-12-26");
    expect(await repos.dailyAyat.get("2026-12-26")).toBeNull();

    expect(await repos.settings.get()).toEqual({ reciterId: "alafasy", reviewFirstPosts: false });
    expect(await repos.settings.set({ reviewFirstPosts: true })).toEqual({ reciterId: "alafasy", reviewFirstPosts: true });
    expect((await repos.settings.set({ reciterId: "minshawi" })).reciterId).toBe("minshawi");
  });
});
