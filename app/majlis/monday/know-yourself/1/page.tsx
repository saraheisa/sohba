import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "@fontsource/amiri-quran/arabic-400.css";
import { CompactHeader } from "@/components/CompactHeader";
import { Jar } from "@/components/series/Jar";
import styles from "@/components/series/KnowYourself.module.css";
import { Scale } from "@/components/series/Scale";
import { Sea } from "@/components/series/Sea";
import { SeriesDate } from "@/components/series/SeriesDate";
import { ShipScene } from "@/components/series/ShipScene";
import { knowYourself } from "@/data/series/know-yourself";

const path = "/majlis/monday/know-yourself/1";
const title = "اعرف من أنت: مراجعة المجلس الأول | صُحبة";
const description =
  "الإنسان جسد وروح، ولكلّ منهما غذاء من جنس أصله. مراجعة المجلس الأول من كتاب «الخواء الروحي في زماننا المعاصر» للأستاذة شادية حمود.";
const date = knowYourself.lessons.find((lesson) => lesson.href === path)?.date ?? "";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: { title, description, url: path },
};

function Ayah({ children, source }: { children: ReactNode; source: string }) {
  return (
    <span className={styles.ayah}>
      <q>{children}</q> <cite>{source}</cite>
    </span>
  );
}

function Heading({ id, pages, children }: { id: string; pages?: string; children: ReactNode }) {
  return (
    <header className={styles.heading}>
      <h2 id={id}>{children}</h2>
      {pages && <p>{pages}</p>}
    </header>
  );
}

const comparison = [
  ["الأصل", "من تراب", "نفخة من الله، نُسبت إليه تشريفًا"],
  ["الغذاء", "مادي، من الأرض", "رباني، من الله"],
  ["بعد الموت", "يتحلل ويعود إلى التراب", "إن التزمت بغذائها صعدت إلى عليين"],
  ["تبحث عن الاكتفاء في", "الخلود إلى الأرض", "الاتصال بالله"],
] as const;

export default function LessonOne() {
  return (
    // LoadingGate lifts its cover only when it finds a .page-shell.
    <main className={`page-shell ${styles.page}`}>
      <CompactHeader title="اعرف من أنت" />

      <header className={styles.hero}>
        <ShipScene />
        <div className={styles.heroText}>
          <Link className={styles.back} href="/majlis/monday" transitionTypes={["nav-back"]}>
            مجلس الاثنين
          </Link>
          <h1>اعرف من أنت</h1>
          <p className={styles.lessonName}>مراجعة المجلس الأول</p>
          <SeriesDate date={date} />
        </div>
      </header>

      <section className={styles.idea} aria-labelledby="idea">
        <div className={styles.inner}>
          <h2 id="idea">الفكرة في سطر</h2>
          <p className={styles.ideaText}>
            الإنسان جسد وروح، ولكلّ منهما غذاء من جنس أصله. الجسد من التراب وغذاؤه منه، والروح نفخة من الله وغذاؤها الصلة به.
            وإذا نقص هذا الغذاء حصل الخواء الروحي.
          </p>
          <p className={styles.source}>
            من كتاب «الخواء الروحي في زماننا المعاصر» للأستاذة شادية حمود، ص ٩ إلى ١١ وص ٤٦ إلى ٥١.
          </p>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="who">
        <div className={styles.inner}>
          <Heading id="who" pages="ص ٩ و١٠">
            من أنا؟
          </Heading>
          <p className={styles.lead}>الإنسان مكوّن من شقين: مادة وروح.</p>
          <Ayah source="الحجر: ٢٩">فَإِذَا سَوَّيْتُهُ وَنَفَخْتُ فِيهِ مِن رُّوحِي فَقَعُوا لَهُ سَاجِدِينَ</Ayah>
          <p className={styles.lead}>الجسد هو السفينة، والروح هي الربّان الذي يقودها إلى غايتها.</p>
          <div className={styles.halves}>
            <p className={styles.earth}>الطين يميل إلى الأرض وحب الدنيا</p>
            <p className={styles.light}>والروح تميل إلى الخير والسمو</p>
          </div>
          <p className={styles.lead}>الشق الذي نغذيه أكثر هو الذي ترجح كفته.</p>
          <Scale />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="compare">
        <div className={styles.inner}>
          <Heading id="compare">الجسد والروح: مقارنة</Heading>
          <table className={styles.table}>
            <thead>
              <tr>
                <td />
                <th scope="col">الجسد</th>
                <th scope="col">الروح</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map(([label, body, soul]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{body}</td>
                  <td>{soul}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={styles.night} aria-labelledby="void">
        <div className={`${styles.inner} ${styles.split}`}>
          <div className={styles.stack}>
            <Heading id="void" pages="ص ٤٦">
              ما هو الخواء الروحي؟
            </Heading>
            <p className={styles.lead}>خلوّ الروح أو نقص إمدادها من الغذاء الموافق لطبيعتها العلوية التي فُطرت عليها.</p>
            <p>
              المقصود خواء من الغذاء الحقيقي، وليس خواءً مطلقًا (ص ١٠). فالمعدة قد تمتلئ بما لا ينفع، والروح كذلك قد تُغمر بالشهوات
              والملهيات وتبقى جائعة.
            </p>
          </div>
          <Jar />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="food">
        <div className={styles.inner}>
          <Heading id="food" pages="ص ٤٦ إلى ٤٩">
            ما غذاء الروح؟
          </Heading>
          <ol className={styles.foods}>
            <li>
              <svg className={styles.niche} viewBox="0 0 80 100" aria-hidden="true">
                <path d="M6 98V44C6 24 24 14 40 2c16 12 34 22 34 42v54Z" />
                <path d="M40 78C24 66 18 58 18 48c0-12 16-15 22-4 6-11 22-8 22 4 0 10-6 18-22 30Z" fill="#ffd98a" stroke="none" />
              </svg>
              <div>
                <h3>التقوى</h3>
                <Ayah source="البقرة: ١٩٧">وَتَزَوَّدُوا فَإِنَّ خَيْرَ الزَّادِ التَّقْوَىٰ</Ayah>
                <p>وكل طاعة فيها رضا الله زاد للروح.</p>
              </div>
            </li>
            <li>
              <svg className={styles.niche} viewBox="0 0 80 100" aria-hidden="true">
                <path d="M6 98V44C6 24 24 14 40 2c16 12 34 22 34 42v54Z" />
                <path d="M22 84V52c0-10 9-16 18-23 9 7 18 13 18 23v32Z" fill="#ffd98a" stroke="none" />
                <path d="M30 84V56c0-6 5-10 10-14 5 4 10 8 10 14v28Z" fill="#3f5424" stroke="none" />
              </svg>
              <div>
                <h3>الصلاة</h3>
                <p>
                  في سورة المائدة جاءت آية الوضوء للصلاة (٦) بعد آيات الطيبات من الطعام، فانتقل الكلام من غذاء الجسم إلى غذاء الروح.
                </p>
              </div>
            </li>
            <li>
              <svg className={styles.niche} viewBox="0 0 80 100" aria-hidden="true">
                <path d="M6 98V44C6 24 24 14 40 2c16 12 34 22 34 42v54Z" />
                <circle cx="40" cy="50" r="18" fill="none" stroke="#ffd98a" strokeWidth="7" strokeDasharray="0.1 9.42" strokeLinecap="round" />
                <path d="M40 72v16" stroke="#ffd98a" strokeWidth="4" strokeLinecap="round" />
              </svg>
              <div>
                <h3>الذكر</h3>
                <Ayah source="طه: ١٤">وَأَقِمِ الصَّلَاةَ لِذِكْرِي</Ayah>
                <p>
                  وكان ابن تيمية يجلس يذكر الله إلى قريب من انتصاف النهار ويقول: «هذه غدوتي، ولو لم أتغدّ هذا الغذاء لسقطت قوتي».
                </p>
              </div>
            </li>
            <li>
              <svg className={styles.niche} viewBox="0 0 80 100" aria-hidden="true">
                <path d="M6 98V44C6 24 24 14 40 2c16 12 34 22 34 42v54Z" />
                <circle cx="40" cy="54" r="10" fill="#ffd98a" stroke="none" />
                <path d="M40 32v6M40 70v6M18 54h6M56 54h6M25 39l4 4M51 65l4 4M55 39l-4 4M29 65l-4 4" stroke="#ffd98a" strokeWidth="3.5" strokeLinecap="round" />
              </svg>
              <div>
                <h3>القرب من الله</h3>
                <p>
                  قال النبي ﷺ عن وصاله في الصيام: «إني أبيت يطعمني ربي ويسقيني» (البخاري). وهو غذاء للقلب والروح، وليس طعامًا بالفم.
                </p>
              </div>
            </li>
          </ol>
        </div>
      </section>

      <section className={styles.dusk} aria-labelledby="substitute">
        <div className={styles.inner}>
          <Heading id="substitute" pages="ص ٤٩ إلى ٥١">
            الغذاء البديل وأثره
          </Heading>
          <ul className={styles.fading}>
            <li>
              الجائع إذا أكل أي طعام استغنى به عن الأنفع. والروح كذلك: قد ينشغل الإنسان بأحاديث الدنيا فيستغني بها عن كتاب ربه.
            </li>
            <li>
              إذا أُهمل غذاء الروح أو استُبدل بأفكار زائفة أو بملذات الجسد، ضعفت وتاهت.
              <Ayah source="طه: ١٢٤">وَمَنْ أَعْرَضَ عَن ذِكْرِي فَإِنَّ لَهُ مَعِيشَةً ضَنكًا</Ayah>
            </li>
            <li>الغرائز إن لم تتربّ أخذت أشواق الروح لحسابها، فيُحجب الإنسان عن مشاعره العلوية.</li>
          </ul>
          <p className={styles.dawn}>
            وإذا اتصلت الروح بخالقها ربح الإنسان الدنيا والآخرة معًا <small>(ص ١١)</small>
          </p>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="nafs">
        <div className={styles.inner}>
          <p className={styles.aside}>من نقاط المجلس، وشرحها في صفحات أخرى</p>
          <Heading id="nafs" pages="ص ٣٩ إلى ٤٥">
            الفرق بين النفس والروح
          </Heading>
          <p>
            للعلماء قولان: أنهما شيء واحد، أو أنهما مختلفتان. ورجّحت المؤلفة أنهما مختلفتان مع وجود تداخل بينهما.
          </p>
          <div className={styles.circles}>
            <div className={styles.soulCircle}>
              <h3>الروح</h3>
              <p>سر من الله، لا تمرض، لكنها تعطش وتُروى بذكر الله وطاعته.</p>
            </div>
            <div className={styles.nafsCircle}>
              <h3>النفس</h3>
              <p>تفاعل الروح مع العالم المادي. لها إرادة وتميل إلى الشهوات، وهي التي تُزكّى أو تُدسّى وتُسأل عما كسبت.</p>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="states">
        <div className={styles.inner}>
          <Heading id="states" pages="ص ٨٠">
            أحوال النفس
          </Heading>
          <ol className={styles.states}>
            <li>
              <Sea state="storm" />
              <h3>الأمّارة بالسوء</h3>
              <Ayah source="يوسف: ٥٣">إِنَّ النَّفْسَ لَأَمَّارَةٌ بِالسُّوءِ</Ayah>
              <p>
                <b>أثرها على الروح:</b> تمنع عنها غذاءها بالمعاصي
              </p>
            </li>
            <li>
              <Sea state="swell" />
              <h3>اللوّامة</h3>
              <Ayah source="القيامة: ٢">وَلَا أُقْسِمُ بِالنَّفْسِ اللَّوَّامَةِ</Ayah>
              <p>
                <b>أثرها على الروح:</b> في حالة صراع
              </p>
            </li>
            <li>
              <Sea state="calm" />
              <h3>المطمئنة</h3>
              <Ayah source="الفجر: ٢٧">يَا أَيَّتُهَا النَّفْسُ الْمُطْمَئِنَّةُ</Ayah>
              <p>
                <b>أثرها على الروح:</b> قريبة من خالقها، وتغذي الروح بالسكينة
              </p>
            </li>
          </ol>
          <Link className={styles.end} href="/majlis/monday" transitionTypes={["nav-back"]}>
            الرجوع لمجلس الاثنين
          </Link>
        </div>
      </section>
    </main>
  );
}
