import type { DeviceRecord, DispatchLog } from "@/lib/push/types";
import { LOG_LIMIT, type PushStore } from "@/lib/push/store/types";

type Command = (string | number)[];

/**
 * Upstash-compatible Redis over its REST API (plain fetch, no extra dependency).
 * Works on hosts whose disk is wiped on every deploy, and across several instances.
 */
export class RedisStore implements PushStore {
  readonly kind = "redis" as const;
  private readonly prefix: string;
  private readonly url: string;
  private readonly token: string;

  constructor(url: string, token: string, prefix: string) {
    this.url = url;
    this.token = token;
    this.prefix = prefix;
  }

  private key(name: string): string {
    return `${this.prefix}${name}`;
  }

  private async call<T>(path: string, body: unknown): Promise<T> {
    const response = await fetch(`${this.url}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Redis HTTP ${response.status}`);
    return (await response.json()) as T;
  }

  private async command<T>(command: Command): Promise<T> {
    const data = await this.call<{ result?: T; error?: string }>("", command);
    if (data.error) throw new Error(`Redis: ${data.error}`);
    return data.result as T;
  }

  private async pipeline(commands: Command[]): Promise<unknown[]> {
    if (commands.length === 0) return [];
    const data = await this.call<{ result?: unknown; error?: string }[]>("/pipeline", commands);
    const failed = data.find((item) => item.error);
    if (failed) throw new Error(`Redis: ${failed.error}`);
    return data.map((item) => item.result);
  }

  private parseDevice(raw: unknown): DeviceRecord | null {
    if (typeof raw !== "string") return null;
    try {
      return JSON.parse(raw) as DeviceRecord;
    } catch {
      return null;
    }
  }

  async listDevices() {
    const flat = await this.command<string[]>(["HGETALL", this.key("devices")]);
    const devices: DeviceRecord[] = [];
    for (let i = 1; i < (flat?.length ?? 0); i += 2) {
      const device = this.parseDevice(flat[i]);
      if (device) devices.push(device);
    }
    return devices;
  }

  async getDevice(id: string) {
    return this.parseDevice(await this.command<string | null>(["HGET", this.key("devices"), id]));
  }

  async findDeviceByEndpoint(endpoint: string) {
    const id = await this.command<string | null>(["HGET", this.key("endpoints"), endpoint]);
    return id ? this.getDevice(id) : null;
  }

  async putDevice(record: DeviceRecord) {
    const [previous, endpointOwner] = await this.pipeline([
      ["HGET", this.key("devices"), record.id],
      ["HGET", this.key("endpoints"), record.endpoint],
    ]);
    const commands: Command[] = [
      ["HSET", this.key("devices"), record.id, JSON.stringify(record)],
      ["HSET", this.key("endpoints"), record.endpoint, record.id],
    ];
    const old = this.parseDevice(previous);
    if (old && old.endpoint !== record.endpoint) commands.push(["HDEL", this.key("endpoints"), old.endpoint]);
    // The same browser endpoint must never belong to two records.
    if (typeof endpointOwner === "string" && endpointOwner !== record.id) {
      commands.push(["HDEL", this.key("devices"), endpointOwner]);
    }
    await this.pipeline(commands);
  }

  async removeDevices(ids: string[]) {
    if (ids.length === 0) return;
    const raw = await this.command<(string | null)[]>(["HMGET", this.key("devices"), ...ids]);
    const endpoints = raw.map((item) => this.parseDevice(item)?.endpoint).filter((item): item is string => Boolean(item));
    const commands: Command[] = [["HDEL", this.key("devices"), ...ids]];
    if (endpoints.length > 0) commands.push(["HDEL", this.key("endpoints"), ...endpoints]);
    await this.pipeline(commands);
  }

  async claim(key: string, ttlSeconds: number) {
    const result = await this.command<string | null>(["SET", this.key(`claim:${key}`), "1", "NX", "EX", ttlSeconds]);
    return result === "OK";
  }

  async release(key: string) {
    await this.command(["DEL", this.key(`claim:${key}`)]);
  }

  async appendLog(entry: DispatchLog) {
    await this.pipeline([
      ["LPUSH", this.key("logs"), JSON.stringify(entry)],
      ["LTRIM", this.key("logs"), 0, LOG_LIMIT - 1],
    ]);
  }

  async recentLogs(limit: number) {
    const raw = await this.command<string[]>(["LRANGE", this.key("logs"), 0, limit - 1]);
    return (raw ?? []).flatMap((item) => {
      try {
        return [JSON.parse(item) as DispatchLog];
      } catch {
        return [];
      }
    });
  }

  async getMeta(key: string) {
    return this.command<string | null>(["HGET", this.key("meta"), key]);
  }

  async setMeta(key: string, value: string) {
    await this.command(["HSET", this.key("meta"), key, value]);
  }
}
