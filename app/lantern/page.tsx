import type { Metadata } from "next";
import { ActionLink } from "@/components/ActionLink";
import { LanternRoom } from "@/components/lantern/LanternRoom";
import { PageFrame } from "@/components/PageFrame";
import { adminConfigured, isAdmin } from "@/lib/admin/session";

export const metadata: Metadata = {
  title: "ركن الفانوس",
  robots: { index: false, follow: false, nocache: true },
};

export default async function LanternPage() {
  const unlocked = await isAdmin();
  return (
    <PageFrame wide>
      <ActionLink href="/" variant="quiet">
        الرجوع للصفحة الرئيسية
      </ActionLink>
      <LanternRoom initiallyUnlocked={unlocked} configured={adminConfigured()} />
    </PageFrame>
  );
}
