"use client";

import { useSyncExternalStore } from "react";
import { formatLocalTime, type Schedule } from "@/lib/schedule";

function subscribeToNothing() {
  return () => {};
}

export function LocalTime({ schedule }: { schedule: Schedule }) {
  const time = useSyncExternalStore(
    subscribeToNothing,
    () => formatLocalTime(schedule),
    () => "",
  );

  return <bdi className="local-time">{time && `(${time} بتوقيتك)`}</bdi>;
}
