import type { Metadata } from "next";
import Image from "next/image";
import { ActionLink } from "@/components/ActionLink";
import { CompactHeader } from "@/components/CompactHeader";
import { GuideGroup } from "@/components/GuideGroup";
import { Initiatives } from "@/components/Initiatives";
import { PageFrame } from "@/components/PageFrame";
import { WelcomeCard } from "@/components/WelcomeCard";
import { welcomeGroups } from "@/data/welcome";

const title = "أهلًا بيكم في صُحبة";
const description = "دليل الأعضاء الجداد في صُحبة: جروباتنا وقواعدها وروابطها.";

export const metadata: Metadata = {
  title,
  description,
  robots: { index: false, follow: false },
  alternates: { canonical: "/welcome" },
  openGraph: { title, description, url: "/welcome" },
};

export default function WelcomePage() {
  return (
    <PageFrame>
      <CompactHeader title={title} />
      <Image
        className="brand-logo"
        src="/logo.jpg"
        alt="شعار صُحبة"
        width={220}
        height={220}
        priority
      />
      <h1 className="page-title">{title} 🌱</h1>
      <WelcomeCard note="اتفضلوا اتعرفوا على جروباتنا قبل ما تبدأوا.">
        <p>
          نوّرتونا وشرّفتونا 🤍
          <br />
          صُحبة مساحة اجتمعنا فيها على حب الله، نتعلم ونتذكّر ونسند بعض في الطريق.
        </p>
      </WelcomeCard>
      <h2 className="section-title">جروباتنا</h2>
      <p className="closing-note welcome-alert">⚠️ لازم تدخلوا الجروبين الاتنين، لكل واحد دوره</p>
      {welcomeGroups.map((group) => (
        <GuideGroup key={group.id} group={group} />
      ))}
      <Initiatives />
      <h2 className="section-title">التعارف</h2>
      <WelcomeCard>
        <p>لو حابة نبعتلك التعارف اللي حصل بينا قبل ما تنضمي، قولي لنا بس وهنبعته لك بكل حب 🤍</p>
      </WelcomeCard>
      <h2 className="section-title">روابط ثابتة</h2>
      <ActionLink href="/" variant="quiet">
        المجالس والدورات واللينكات المفيدة
      </ActionLink>
      <WelcomeCard>
        <p>لو محتاجة أي استفسار إحنا معاكم على الشات، أو ابعتي رسالة خاصة لأي أدمن 🌱</p>
      </WelcomeCard>
      <p className="closing-note">
        اللهم اجمعنا في الدنيا على طاعتك، وفي الآخرة في جنتك، واجعل صُحبتنا خالصة لوجهك الكريم. آمين 🤍
      </p>
    </PageFrame>
  );
}
