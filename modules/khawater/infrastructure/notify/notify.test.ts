import { describe, expect, it } from "vitest";
import { wantsKhawater } from "@/lib/push/devices";
import type { DeviceRecord } from "@/lib/push/types";
import { parseKhawaterChoice } from "@/lib/push/validate";
import { MemoryOutbox } from "./outbox";
import { inQuietHours, PushNotifier } from "./push-notifier";

describe("khatera notifications", () => {
  it("stays quiet between 23:00 and 07:00 Cairo", () => {
    expect(inQuietHours(new Date("2026-12-25T21:30:00Z"))).toBe(true); // 23:30 Cairo
    expect(inQuietHours(new Date("2026-12-25T04:59:00Z"))).toBe(true); // 06:59 Cairo
    expect(inQuietHours(new Date("2026-12-25T05:00:00Z"))).toBe(false); // 07:00 Cairo
  });

  it("queues a job with the shown name and label, oldest first", async () => {
    const outbox = new MemoryOutbox();
    const notifier = new PushNotifier(outbox);
    const base = {
      id: "x",
      authorId: "a",
      body: "خاطرة جميلة جدا",
      loveCount: 0,
      status: "published" as const,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    await notifier.khateraPublished({ ...base, shortId: "AAAAAAAA", authorName: null, ranges: [{ surah: 94, from: 5, to: 6 }] });
    await notifier.khateraPublished({ ...base, shortId: "BBBBBBBB", authorName: "مريم", ranges: [{ surah: 13, from: 28, to: 28 }] });
    const jobs = await outbox.take(10);
    expect(jobs.map((job) => [job.shortId, job.name, job.label])).toEqual([
      ["AAAAAAAA", "إحدى الصُحبة", "الشرح · ٥–٦"],
      ["BBBBBBBB", "مريم", "الرعد · ٢٨"],
    ]);
    await outbox.restore(jobs);
    expect(await outbox.take(1)).toEqual([jobs[0]]);
  });

  it("sends new khawater only to devices that kept the choice on", () => {
    const device = (khawater?: boolean): DeviceRecord => ({
      id: "d",
      endpoint: "https://push.example/1",
      keys: { p256dh: "p", auth: "a" },
      majlis: [],
      khawater,
      label: "Chrome",
      createdAt: "",
      updatedAt: "",
    });
    expect(wantsKhawater(device(undefined))).toBe(true); // saved before the choice existed
    expect(wantsKhawater(device(true))).toBe(true);
    expect(wantsKhawater(device(false))).toBe(false);
    expect(parseKhawaterChoice(false)).toBe(false);
    expect(parseKhawaterChoice("no")).toBeNull();
  });
});
