import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { allMajlisSlugs } from "@/lib/push/validate";
import type { DeviceRecord, DispatchLog } from "@/lib/push/types";
import { LOG_LIMIT, type PushStore } from "@/lib/push/store/types";

interface FileData {
  version: 2;
  devices: DeviceRecord[];
  /** claim key → expiry (ms since epoch) */
  claims: Record<string, number>;
  logs: DispatchLog[];
  meta: Record<string, string>;
}

const empty = (): FileData => ({ version: 2, devices: [], claims: {}, logs: [], meta: {} });

/** Reads the v2 format, and upgrades the first implementation's { subscriptions, sent } file. */
function normalize(raw: unknown): FileData {
  if (!raw || typeof raw !== "object") return empty();
  const data = raw as Partial<FileData> & { subscriptions?: unknown };
  if (data.version === 2) {
    return {
      version: 2,
      devices: Array.isArray(data.devices) ? data.devices : [],
      claims: data.claims && typeof data.claims === "object" ? data.claims : {},
      logs: Array.isArray(data.logs) ? data.logs : [],
      meta: data.meta && typeof data.meta === "object" ? data.meta : {},
    };
  }
  const legacy = Array.isArray(data.subscriptions) ? data.subscriptions : [];
  const now = new Date().toISOString();
  const devices: DeviceRecord[] = [];
  for (const item of legacy) {
    const sub = item as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
    if (typeof sub.endpoint !== "string" || typeof sub.keys?.p256dh !== "string" || typeof sub.keys.auth !== "string") {
      continue;
    }
    devices.push({
      id: randomUUID(),
      endpoint: sub.endpoint,
      keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
      majlis: allMajlisSlugs(),
      label: "جهاز قديم",
      createdAt: now,
      updatedAt: now,
    });
  }
  return { ...empty(), devices };
}

export class FileStore implements PushStore {
  readonly kind = "file" as const;
  private readonly file: string;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(directory: string) {
    this.file = path.join(directory, "push-store.json");
  }

  private async read(): Promise<FileData> {
    try {
      return normalize(JSON.parse(await readFile(this.file, "utf8")));
    } catch {
      return empty();
    }
  }

  private async write(data: FileData): Promise<void> {
    await mkdir(path.dirname(this.file), { recursive: true });
    // Write then rename, so a crash mid-write never leaves a half-written store.
    const temp = `${this.file}.${process.pid}.tmp`;
    await writeFile(temp, JSON.stringify(data, null, 2));
    await rename(temp, this.file);
  }

  /** Every operation, reads included, runs one at a time so claim() is atomic in this process. */
  private run<T>(task: (data: FileData) => Promise<{ result: T; changed: boolean }>): Promise<T> {
    const next = this.queue.then(async () => {
      const data = await this.read();
      const { result, changed } = await task(data);
      if (changed) await this.write(data);
      return result;
    });
    this.queue = next.catch(() => undefined);
    return next;
  }

  listDevices() {
    return this.run(async (data) => ({ result: [...data.devices], changed: false }));
  }

  getDevice(id: string) {
    return this.run(async (data) => ({
      result: data.devices.find((device) => device.id === id) ?? null,
      changed: false,
    }));
  }

  findDeviceByEndpoint(endpoint: string) {
    return this.run(async (data) => ({
      result: data.devices.find((device) => device.endpoint === endpoint) ?? null,
      changed: false,
    }));
  }

  putDevice(record: DeviceRecord) {
    return this.run(async (data) => {
      data.devices = data.devices.filter(
        (device) => device.id !== record.id && device.endpoint !== record.endpoint,
      );
      data.devices.push(record);
      return { result: undefined, changed: true };
    });
  }

  removeDevices(ids: string[]) {
    if (ids.length === 0) return Promise.resolve();
    const gone = new Set(ids);
    return this.run(async (data) => {
      const before = data.devices.length;
      data.devices = data.devices.filter((device) => !gone.has(device.id));
      return { result: undefined, changed: data.devices.length !== before };
    });
  }

  claim(key: string, ttlSeconds: number) {
    return this.run(async (data) => {
      const now = Date.now();
      for (const [claimKey, expires] of Object.entries(data.claims)) {
        if (expires <= now) delete data.claims[claimKey];
      }
      if (data.claims[key]) return { result: false, changed: false };
      data.claims[key] = now + ttlSeconds * 1000;
      return { result: true, changed: true };
    });
  }

  release(key: string) {
    return this.run(async (data) => {
      if (!(key in data.claims)) return { result: undefined, changed: false };
      delete data.claims[key];
      return { result: undefined, changed: true };
    });
  }

  appendLog(entry: DispatchLog) {
    return this.run(async (data) => {
      data.logs = [entry, ...data.logs].slice(0, LOG_LIMIT);
      return { result: undefined, changed: true };
    });
  }

  recentLogs(limit: number) {
    return this.run(async (data) => ({ result: data.logs.slice(0, limit), changed: false }));
  }

  getMeta(key: string) {
    return this.run(async (data) => ({ result: data.meta[key] ?? null, changed: false }));
  }

  setMeta(key: string, value: string) {
    return this.run(async (data) => {
      data.meta[key] = value;
      return { result: undefined, changed: true };
    });
  }
}
