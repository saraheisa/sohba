import type { DeviceRecord, DispatchLog } from "@/lib/push/types";

export type StoreKind = "file" | "redis";

export interface PushStore {
  readonly kind: StoreKind;
  listDevices(): Promise<DeviceRecord[]>;
  getDevice(id: string): Promise<DeviceRecord | null>;
  findDeviceByEndpoint(endpoint: string): Promise<DeviceRecord | null>;
  /** Insert or replace by id, keeping the endpoint → id index in step. */
  putDevice(record: DeviceRecord): Promise<void>;
  removeDevices(ids: string[]): Promise<void>;
  /**
   * Atomically take a one-time key. Returns false when someone already holds it.
   * This is what stops a reminder from going out twice.
   */
  claim(key: string, ttlSeconds: number): Promise<boolean>;
  release(key: string): Promise<void>;
  appendLog(entry: DispatchLog): Promise<void>;
  recentLogs(limit: number): Promise<DispatchLog[]>;
  getMeta(key: string): Promise<string | null>;
  setMeta(key: string, value: string): Promise<void>;
}

export const LOG_LIMIT = 40;
