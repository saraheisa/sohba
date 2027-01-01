"use client";

import { useSyncExternalStore } from "react";
import { checking, siteMoveStore, type SiteMoveState } from "@/lib/site-move";

export function useSiteMove(): SiteMoveState {
  return useSyncExternalStore(siteMoveStore.subscribe, siteMoveStore.get, () => checking);
}
