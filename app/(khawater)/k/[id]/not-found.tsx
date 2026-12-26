import { NotFoundView } from "@/components/not-found/NotFoundView";

/** A khatera link that leads nowhere: deleted, hidden, or mistyped. */
export default function KhateraNotFound() {
  return (
    <NotFoundView
      title="الخاطرة دي مش موجودة"
      text="يمكن صاحبتها حذفتها، أو الرابط ناقص."
      action={{ href: "/khawater", label: "اقرئي خواطر الصُحبة" }}
      secondary={{ href: "/khawater/new", label: "اكتبي خاطرتك" }}
    />
  );
}
