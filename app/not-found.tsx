import type { Metadata } from "next";
import { NotFoundView } from "@/components/not-found/NotFoundView";

export const metadata: Metadata = { title: "الصفحة مش موجودة | صُحبة", robots: { index: false } };

export default function NotFound() {
  return (
    <NotFoundView
      title="الصفحة دي مش موجودة"
      text="يمكن الرابط اتغيّر أو اتكتب غلط."
      action={{ href: "/", label: "الصفحة الرئيسية" }}
      secondary={{ href: "/khawater", label: "خواطر الصُحبة" }}
    />
  );
}
