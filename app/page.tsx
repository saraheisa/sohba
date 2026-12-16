import Image from "next/image";
import { CompactHeader } from "@/components/CompactHeader";
import { WelcomeEntry } from "@/components/WelcomeEntry";
import { LocalTimezone } from "@/components/LocalTimezone";
import { PageFrame } from "@/components/PageFrame";
import { ResourceSection } from "@/components/ResourceSection";
import { resourceSections } from "@/data/resources";

export default function HomePage() {
  return (
    <PageFrame>
      <CompactHeader title="صُحبة | روابط ثابتة" />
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
        <LocalTimezone />
      </p>
      <p className="tap-note">👆 اضغطي على أي كارت وهيفتح لك الرابط مباشرة</p>
      <WelcomeEntry />
      {resourceSections.map((section) => (
        <ResourceSection key={section.title} section={section} />
      ))}
      <p className="closing-note">
        صُحبة.. اجتمعنا في حب الله ونرجو أن يجمعنا الله في جنته
      </p>
    </PageFrame>
  );
}
