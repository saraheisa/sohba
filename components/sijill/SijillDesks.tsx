"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { LanternError, lanternErrorText } from "@/components/lantern/api";
import { ReciterDesk, ReportsDesk } from "@/components/lantern/KhawaterDesks";
import lantern from "@/components/lantern/lantern.module.css";

/** «القارئ» and «البلاغات», moved here from the lantern behind «السجل»'s own password. */
export function SijillDesks() {
  const router = useRouter();
  const onError = useCallback(
    (error: unknown) => {
      if (error instanceof LanternError && error.status === 401) {
        router.refresh();
        return "انتهت الجلسة. ادخلي مرة أخرى.";
      }
      return lanternErrorText(error);
    },
    [router],
  );

  return (
    <div className={lantern.grid}>
      <ReciterDesk onError={onError} />
      <ReportsDesk onError={onError} />
    </div>
  );
}
