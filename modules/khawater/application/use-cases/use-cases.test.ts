import { describe, expect, it } from "vitest";
import { DomainError } from "../../domain/errors";
import { BODY, makeDeps, sharh } from "../../test/fakes";
import { getDailyAyah, listDailyAyat, setDailyAyah, updateSettings } from "./daily-ayah";
import { addLoves, recordShare, reportKhatera } from "./engage";
import { getModerationQueue, moderate } from "./moderation";
import { deleteKhatera, editKhatera } from "./own-khatera";
import { publishKhatera } from "./publish-khatera";
import { countToday, getFeed, getKhatera, getKhawaterOnAyah, getNeighbors } from "./read-khawater";
import { listTrail } from "./trail";

async function codeOf(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    return error instanceof DomainError ? error.code : String(error);
  }
  return null;
}

const publish = (deps: ReturnType<typeof makeDeps>["deps"], overrides: Partial<Parameters<typeof publishKhatera>[1]> = {}) =>
  publishKhatera(deps, { ranges: [sharh], body: BODY, displayName: "مريم", ip: "1.1.1.1", ...overrides });

describe("publishing", () => {
  it("publishes with a name, creates a guest author and queues a notification", async () => {
    const { deps, identity, notifier } = makeDeps();
    const view = await publish(deps);
    expect(view.name).toBe("مريم");
    expect(view.label).toBe("الشرح · ٥–٦");
    expect(view.isOwner).toBe(true);
    expect(identity.created).toBe(1);
    expect(notifier.published).toHaveLength(1);
    expect((await deps.authors.findById(identity.current_!.id))?.displayName).toBe("مريم");
  });

  it("publishes anonymously without revealing her saved name", async () => {
    const { deps } = makeDeps();
    await publish(deps);
    const anonymous = await publish(deps, { displayName: null });
    expect(anonymous.anonymous).toBe(true);
    expect(anonymous.name).toBe("إحدى الصُحبة");
  });

  it("validates before creating an author", async () => {
    const { deps, identity } = makeDeps();
    expect(await codeOf(publish(deps, { body: "قصير" }))).toBe("body-too-short");
    expect(identity.created).toBe(0);
  });

  it("limits posts per device", async () => {
    const { deps } = makeDeps();
    for (let i = 0; i < 5; i += 1) await publish(deps);
    expect(await codeOf(publish(deps))).toBe("rate-limited");
  });

  it("asks a new device for the human check when it's on", async () => {
    const { deps, humanCheck } = makeDeps();
    humanCheck.on = true;
    expect(await codeOf(publish(deps, { humanToken: "bad" }))).toBe("human-check-failed");
    const ok = await publish(deps, { humanToken: "good-token" });
    expect(ok.status).toBe("published");
    // After a first published khatera the check isn't asked again.
    expect((await publish(deps, { humanToken: null })).status).toBe("published");
  });

  it("tells the notifier which push device wrote it, so that device is skipped", async () => {
    const { deps, notifier } = makeDeps();
    await publish(deps, { pushDevice: "device-1" });
    await publish(deps);
    expect(notifier.skipped).toEqual(["device-1", undefined]);
  });

  it("publishes first khawater straight away while the review switch is hidden", async () => {
    const { deps } = makeDeps();
    await updateSettings(deps, { reviewFirstPosts: true });
    expect((await publish(deps)).status).toBe("published");
  });

  it("approves a waiting khatera and notifies then", async () => {
    const { deps, store, notifier, identity } = makeDeps();
    const { author } = await identity.ensure();
    const first = await store.create({ shortId: "Pend1234", authorId: author.id, authorName: null, body: BODY, ranges: [sharh], status: "pending" });
    expect(notifier.published).toHaveLength(0);

    const queue = await getModerationQueue(deps);
    expect(queue.pending.map((item) => item.id)).toEqual([first.id]);
    await moderate(deps, first.id, "approve");
    expect((await deps.khawater.findById(first.id))?.status).toBe("published");
    expect(notifier.published).toHaveLength(1);
  });
});

describe("owning a khatera", () => {
  it("lets only the writing device edit or delete", async () => {
    const { deps, identity } = makeDeps();
    const mine = await publish(deps);
    const me = identity.current_;

    const edited = await editKhatera(deps, { shortId: mine.shortId, body: `${BODY} وبس`, displayName: null });
    expect(edited.body.endsWith("وبس")).toBe(true);
    expect(edited.anonymous).toBe(true);

    identity.as(null);
    await identity.ensure();
    expect(await codeOf(editKhatera(deps, { shortId: mine.shortId, body: BODY }))).toBe("not-owner");
    expect(await codeOf(deleteKhatera(deps, mine.shortId))).toBe("not-owner");

    identity.as(me);
    await deleteKhatera(deps, mine.shortId);
    expect(await getKhatera(deps, mine.shortId)).toBeNull();
  });
});

describe("reading", () => {
  it("pages the feed by newest and by most loved", async () => {
    const { deps, setNow } = makeDeps();
    const ids: string[] = [];
    for (let i = 0; i < 5; i += 1) {
      setNow(new Date(Date.UTC(2026, 11, 25, 10, i)));
      ids.push((await publish(deps, { ip: `ip-${i}`, displayName: `اسم ${i}` })).shortId);
    }

    const first = await getFeed(deps, { sort: "latest", limit: 2 });
    expect(first.items.map((item) => item.shortId)).toEqual([ids[4], ids[3]]);
    const second = await getFeed(deps, { sort: "latest", limit: 2, cursor: first.nextCursor! });
    expect(second.items.map((item) => item.shortId)).toEqual([ids[2], ids[1]]);
    expect(second.items[0]!.ayat.verses).toHaveLength(2);

    await addLoves(deps, ids[1]!, 7);
    const loved = await getFeed(deps, { sort: "loved", limit: 1 });
    expect(loved.items[0]!.shortId).toBe(ids[1]);
  });

  it("filters «آية اليوم» to khawater on today's ayah", async () => {
    const { deps } = makeDeps();
    await publish(deps);
    await publish(deps, { ranges: [{ surah: 2, from: 255, to: 255 }] });
    expect((await getFeed(deps, { sort: "today" })).items).toHaveLength(0);

    await setDailyAyah(deps, { day: "2026-12-25", range: { surah: 94, from: 6, to: 6 }, notify: false });
    const today = await getFeed(deps, { sort: "today" });
    expect(today.items.map((item) => item.label)).toEqual(["الشرح · ٥–٦"]);
  });

  it("lists every khatera on an ayah and counts today's", async () => {
    const { deps } = makeDeps();
    await publish(deps);
    await publish(deps, { ranges: [{ surah: 94, from: 6, to: 8 }] });
    await publish(deps, { ranges: [{ surah: 2, from: 255, to: 255 }] });
    const on = await getKhawaterOnAyah(deps, { surah: 94, from: 6, to: 6 });
    expect(on.total).toBe(2);
    expect(await countToday(deps)).toBe(3);
  });

  it("still shows the card when the Quran provider fails", async () => {
    const { deps, quran } = makeDeps();
    const view = await publish(deps);
    quran.fail = true;
    const found = await getKhatera(deps, view.shortId);
    expect(found?.ayat).toEqual({ verses: [], provider: null });
  });
});

describe("engaging", () => {
  it("adds «وصلتني» taps and remembers hers", async () => {
    const { deps, identity } = makeDeps();
    const view = await publish(deps);
    identity.as(null);
    expect(await addLoves(deps, view.shortId, 3)).toBe(3);
    expect(await addLoves(deps, view.shortId, 2)).toBe(5);
    const seen = await getKhatera(deps, view.shortId);
    expect(seen?.myLoves).toBe(5);
    expect(seen?.loveCount).toBe(5);
  });

  it("hides a khatera after five open reports, and «تجاهل» brings it back", async () => {
    const { deps, identity, warnings } = makeDeps();
    const view = await publish(deps);
    for (let i = 0; i < 5; i += 1) {
      identity.as(null);
      await identity.ensure();
      await reportKhatera(deps, view.shortId, "inappropriate", `ip-${i}`);
    }
    expect((await deps.khawater.findById(view.id))?.status).toBe("hidden");
    expect(warnings).toContain("auto-hidden");

    const queue = await getModerationQueue(deps);
    expect(queue.reports[0]?.reasons.inappropriate).toBe(5);
    await moderate(deps, view.id, "ignore");
    expect((await deps.khawater.findById(view.id))?.status).toBe("published");
    expect((await getModerationQueue(deps)).reports).toHaveLength(0);
  });

  it("keeps who posted and who reported in «السجل»", async () => {
    const { deps, identity } = makeDeps();
    const view = await publish(deps, { device: "Safari · iOS" });
    const poster = identity.current_!.id;
    identity.as(null);
    await identity.ensure();
    await reportKhatera(deps, view.shortId, "duplicate", "2.2.2.2", "Chrome · Android");
    const rows = await listTrail(deps);
    expect(rows.map((row) => [row.kind, row.name, row.device, row.ip, row.reason])).toEqual([
      ["report", null, "Chrome · Android", "2.2.2.2", "duplicate"],
      ["khatera", "مريم", "Safari · iOS", "1.1.1.1", null],
    ]);
    expect(rows[1]!.person).toBe(poster.slice(0, 8));
    expect(rows[1]!.shortId).toBe(view.shortId);
  });

  it("opens hidden khawater to the lantern only, and finds neighbours", async () => {
    const { deps, identity } = makeDeps();
    const first = await publish(deps);
    const second = await publish(deps);
    await moderate(deps, first.id, "hide");
    identity.as(null);
    expect(await getKhatera(deps, first.shortId)).toBeNull();
    expect((await getKhatera(deps, first.shortId, { asAdmin: true }))?.status).toBe("hidden");
    expect(await getNeighbors(deps, second)).toEqual({ newer: null, older: null });
  });

  it("records shares only for known channels", async () => {
    const { deps, store } = makeDeps();
    const view = await publish(deps);
    await recordShare(deps, view.shortId, "whatsapp");
    await recordShare(deps, view.shortId, "carrier-pigeon");
    expect(store.sharesOf(view.id).map((share) => share.channel)).toEqual(["whatsapp"]);
  });
});

describe("today's ayah", () => {
  it("shows today's, or the latest earlier one, with the reciter chosen now", async () => {
    const { deps, setNow } = makeDeps();
    await updateSettings(deps, { reciterId: "husary" });
    await setDailyAyah(deps, { day: "2026-12-24", range: sharh, notify: true });
    await updateSettings(deps, { reciterId: "alafasy" });

    const carried = await getDailyAyah(deps);
    expect(carried?.carriedOver).toBe(true);
    expect(carried?.reciter.id).toBe("alafasy"); // a reciter change shows right away
    expect(carried?.ayat.verses).toHaveLength(2);

    await setDailyAyah(deps, { day: "2026-12-25", range: { surah: 2, from: 255, to: 255 }, notify: false });
    const today = await getDailyAyah(deps);
    expect(today?.carriedOver).toBe(false);
    expect(today?.reciter.id).toBe("alafasy");

    setNow(new Date("2026-12-25T23:30:00Z")); // already Dec 26 in Cairo
    expect((await listDailyAyat(deps)).today).toBe("2026-12-26");
  });

  it("refuses more than ten ayat and unknown reciters", async () => {
    const { deps } = makeDeps();
    expect(await codeOf(setDailyAyah(deps, { day: "2026-12-25", range: { surah: 2, from: 1, to: 11 }, notify: false }))).toBe(
      "too-many-ayat",
    );
    expect(await codeOf(updateSettings(deps, { reciterId: "nobody" }))).toBe("unknown-reciter");
  });
});
