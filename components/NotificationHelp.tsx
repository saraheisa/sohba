"use client";

import { useSyncExternalStore } from "react";
import { browserName, isIos, isMac } from "@/lib/push/client";
import styles from "./NotificationHelp.module.css";

type Platform = "mac" | "ios" | "android" | "windows" | "other";

function readPlatform(): Platform {
  if (isIos()) return "ios";
  if (isMac()) return "mac";
  if (/Android/.test(navigator.userAgent)) return "android";
  if (/Windows/.test(navigator.userAgent)) return "windows";
  return "other";
}

const noSubscribe = () => () => {};

const browserLabels = { safari: "Safari", chrome: "Google Chrome", firefox: "Firefox", edge: "Microsoft Edge", other: "المتصفح" };

/**
 * Concrete, platform-specific steps. Used when the permission is blocked, and when the
 * browser received a push but the operating system did not show it (macOS Focus, or
 * the browser switched off in System Settings, is the classic cause).
 */
export function NotificationHelp({ reason }: { reason: "denied" | "hidden" }) {
  const platform = useSyncExternalStore<Platform | "server">(noSubscribe, readPlatform, () => "server");
  const browser = useSyncExternalStore(noSubscribe, browserName, () => "other" as const);
  const app = browserLabels[browser];

  if (platform === "server") return null;

  const siteSteps =
    platform === "ios"
      ? ["افتحي الإعدادات ← الإشعارات ← صُحبة، وفعّلي «السماح بالإشعارات»."]
      : browser === "safari"
        ? ["من قائمة Safari ← الإعدادات ← مواقع الويب ← الإشعارات، واختاري «سماح» لصُحبة."]
        : browser === "firefox"
          ? ["اضغطي على أيقونة القفل جنب العنوان ← امسحي منع الإشعارات، وبعدها فعّلي التذكير تاني."]
          : ["اضغطي على أيقونة الإعدادات/القفل جنب العنوان ← الإشعارات ← «سماح»، وبعدها حدّثي الصفحة."];

  const deviceSteps =
    platform === "mac"
      ? [
          `افتحي إعدادات النظام ← الإشعارات ← ${app}، وفعّلي «السماح بالإشعارات» واختاري شكل «لافتات» أو «تنبيهات».`,
          browser === "safari" ? "في نفس الصفحة، لو لقيتي «صُحبة» في القائمة اتأكدي إنها مفعّلة كمان." : null,
          "اتأكدي إن «التركيز / عدم الإزعاج» مقفول من مركز التحكم.",
        ]
      : platform === "windows"
        ? [`الإعدادات ← النظام ← الإشعارات، وفعّلي ${app}.`, "اتأكدي إن «عدم الإزعاج» مقفول."]
        : platform === "android"
          ? [`الإعدادات ← التطبيقات ← ${app} ← الإشعارات، وفعّليها.`, "اتأكدي إن «عدم الإزعاج» مقفول."]
          : platform === "ios"
            ? ["اتأكدي إن «التركيز» مقفول من مركز التحكم."]
            : ["اتأكدي إن إشعارات المتصفح مفعّلة من إعدادات الجهاز."];

  const steps = (reason === "denied" ? [...siteSteps, ...deviceSteps] : deviceSteps).filter(
    (step): step is string => Boolean(step),
  );

  return (
    <ol className={styles.steps}>
      {steps.map((step) => (
        <li key={step}>{step}</li>
      ))}
    </ol>
  );
}
