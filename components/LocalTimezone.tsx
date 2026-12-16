"use client";

import { useSyncExternalStore } from "react";
import { formatLocalTimezone } from "@/lib/format-timezone";

function subscribeToNothing() {
  return () => {};
}

export function LocalTimezone() {
  const zone = useSyncExternalStore(subscribeToNothing, formatLocalTimezone, () => "");
  if (!zone) return null;

  return <span className="local-zone"> ({zone})</span>;
}
