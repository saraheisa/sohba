import Image from "next/image";
import { ResourceSection } from "@/components/ResourceSection";
import { resourceSections } from "@/data/resources";

export default function HomePage() {
  return (
    <main className="page-shell">
      <div className="page-content">
        <Image
          className="brand-logo"
          src="/logo.jpg"
          alt="شعار صُحبة"
          width={220}
          height={220}
          priority
        />
        <h1 className="page-title">صُحبة | روابط ثابتة</h1>
        <p className="timezone-note">
          🕘 كل المواعيد بتوقيت مصر (القاهرة)، وبين القوسين الموعد بتوقيتك المحلي
        </p>
        {resourceSections.map((section) => (
          <ResourceSection key={section.title} section={section} />
        ))}
        <p className="closing-note">
          صُحبة.. اجتمعنا في حب الله ونرجو أن يجمعنا الله في جنته
        </p>
      </div>
    </main>
  );
}
