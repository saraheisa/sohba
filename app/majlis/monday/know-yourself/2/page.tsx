import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource/amiri-quran/arabic-400.css";
import { CompactHeader } from "@/components/CompactHeader";
import { Choice } from "@/components/series/Choice";
import { Garden } from "@/components/series/Garden";
import styles from "@/components/series/KnowYourself.module.css";
import { Oaths } from "@/components/series/Oaths";
import { Ruins } from "@/components/series/Ruins";
import { SeriesDate } from "@/components/series/SeriesDate";
import { ShipScene } from "@/components/series/ShipScene";
import own from "@/components/series/Tazkiyah.module.css";
import { Ayah, Heading } from "@/components/series/Text";
import { Ways } from "@/components/series/Ways";
import { knowYourself } from "@/data/series/know-yourself";

const path = "/majlis/monday/know-yourself/2";
const title = "اعرف من أنت: مراجعة المجلس الثاني | صُحبة";
const description =
  "تزكية النفس في ضوء سورة الشمس. النفس قابلة للخير والشر، وفلاحها في تزكيتها لا في إعطائها كل ما تريد.";
const date = knowYourself.lessons.find((lesson) => lesson.href === path)?.date ?? "";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: { title, description, url: path },
};

export default function LessonTwo() {
  return (
    // LoadingGate lifts its cover only when it finds a .page-shell.
    <main className={`page-shell ${styles.page}`}>
      <CompactHeader title="اعرف من أنت" />

      <header className={`${styles.hero} ${own.dawn}`}>
        <ShipScene dawn />
        <div className={styles.heroText}>
          <Link className={styles.back} href="/majlis/monday" transitionTypes={["nav-back"]}>
            مجلس الاثنين
          </Link>
          <p className={own.series}>اعرف من أنت: مراجعة المجلس الثاني</p>
          <h1>تزكية النفس</h1>
          <p className={styles.lessonName}>في ضوء سورة الشمس</p>
          <SeriesDate date={date} />
        </div>
      </header>

      <section className={`${styles.idea} ${own.dawn}`} aria-labelledby="idea">
        <div className={styles.inner}>
          <h2 id="idea">الفكرة في سطر</h2>
          <p className={styles.ideaText}>
            النفس قابلة للخير والشر، وفلاحها في تزكيتها لا في إعطائها كل ما تريد، والطريق إلى ذلك هو اتباع الوحي والرسل.
          </p>
          <p className={own.recap}>
            في <Link href="/majlis/monday/know-yourself/1">المجلس الأول</Link> عرفنا أن الجسد سفينة والروح ربّانها، وأن للنفس ثلاث
            أحوال: أمّارة ولوّامة ومطمئنة. وفي هذا المجلس نتعلم كيف نقود السفينة، وسورة الشمس هي دليلها.
          </p>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="revelation">
        <div className={styles.inner}>
          <Heading id="revelation">لماذا نحتاج إلى الوحي؟</Heading>
          <p className={styles.lead}>الشريعة رحمة من الله ورأفة بنا، حتى لا يكلنا إلى أنفسنا.</p>
          <p>وهو المعنى الذي نطلبه في الدعاء:</p>
          <blockquote className={own.dua}>
            «يا حي يا قيوم برحمتك أستغيث، أصلح لي شأني كله، <strong>ولا تكلني إلى نفسي طرفة عين»</strong>
          </blockquote>
          <p>
            ولهذا أرسل الله الرسل، وجعل التزكية من مهامهم. فهم أطباء القلوب، ولا سبيل إلى تزكية النفس إلا من طريقهم.
          </p>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="verses">
        <div className={styles.inner}>
          <Heading id="verses">التزكية في آيتين: بداية ونتيجة</Heading>
          <div className={own.pair}>
            <article>
              <h3>خطاب الله للمؤمنين</h3>
              <Ayah source="البقرة: ١٥١">
                يَتْلُو عَلَيْكُمْ آيَاتِنَا <mark>وَيُزَكِّيكُمْ</mark> وَيُعَلِّمُكُمُ الْكِتَابَ وَالْحِكْمَةَ
              </Ayah>
              <p className={own.order}>
                <b>التزكية</b> <span>قبل</span> <i>التعليم</i>
              </p>
              <p>تطهير الأخلاق أولًا، ليستعد القلب لاستقبال الوحي.</p>
            </article>
            <article>
              <h3>دعاء إبراهيم عليه السلام</h3>
              <Ayah source="البقرة: ١٢٩">
                يَتْلُو عَلَيْهِمْ آيَاتِكَ وَيُعَلِّمُهُمُ الْكِتَابَ وَالْحِكْمَةَ <mark>وَيُزَكِّيهِمْ</mark>
              </Ayah>
              <p className={own.order}>
                <b>التزكية</b> <span>بعد</span> <i>التعليم</i>
              </p>
              <p>التزكية نتيجة للعلم وثمرة له.</p>
            </article>
          </div>
          <p className={styles.lead}>
            فالمعنيان متكاملان: القلب الطاهر يستقبل العلم، والعلم النافع يزيده طهارة.
          </p>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="meaning">
        <div className={styles.inner}>
          <Heading id="meaning">ما معنى التزكية؟</Heading>
          <p className={styles.lead}>
            التزكية في اللغة تجمع معنيين: التطهير والنماء. نزيل الشوائب، فننمو ونقترب من الله رب العالمين.
          </p>
          <div className={own.plant}>
            <Garden />
            <div className={styles.stack}>
              <dl className={own.terms}>
                <dt>التخلية</dt>
                <dd>
                  تنقية النفس من الذنوب والشوائب، وتكون بالتوبة. <b>وهي الأسبق في الترتيب:</b> تُطهَّر الأرض قبل البناء عليها.
                </dd>
                <dt>التحلية</dt>
                <dd>
                  تزيين النفس بالطاعات وخصال الخير. <b>وهي الأصل في المكانة، والتخلية فرع</b>، كما نُقل عن ابن تيمية. فالغاية هي فعل
                  الخير والقرب من الله، وترك الشر يخدم هذه الغاية.
                </dd>
              </dl>
              <p>
                ويجمع بينهما قول ابن تيمية: «ولن ينمو الخير إلا بترك الشر»، وشبّهه بالزرع الذي لا يزكو حتى يُزال عنه الدغل، أي ما
                يفسده من النبات.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className={own.surah} aria-labelledby="surah">
        <div className={`${styles.inner} ${own.surahTitle}`}>
          <h2 id="surah">سورة الشمس</h2>
          <p>دليل قيادة السفينة</p>
        </div>
        <Oaths />
        <div className={own.oath}>
          <div className={styles.inner}>
            <p>أطول قسم في القرآن جاء ليؤكد هذه الحقيقة وحدها، وهذا يبيّن عظم شأن النفس.</p>
            <p className={own.answer}>وجواب القسم:</p>
          </div>
        </div>
        <Choice />
        <div className={own.question}>
          <div className={styles.inner}>
            <h3>هل الفلاح أن أعطي نفسي كل ما تريد؟</h3>
            <p className={own.no}>لا</p>
            <p>
              الآية علّقت الفلاح بالتزكية. والنفس إذا تُركت بلا تزكية قادت صاحبها إلى الطغيان، واتباع الهوى من أول عوارض ذلك.
            </p>
          </div>
        </div>
      </section>

      <section className={`${styles.section} ${own.afterSurah}`} aria-labelledby="truth">
        <div className={styles.inner}>
          <Heading id="truth">حقيقة النفس</Heading>
          <ol className={own.truths}>
            <li>
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle cx="60" cy="60" r="46" fill="#f9cf7c" />
                <circle cx="60" cy="60" r="56" fill="none" stroke="#d9a14e" strokeWidth="1.5" strokeDasharray="2 7" strokeLinecap="round" />
              </svg>
              <div>
                <h3>مفطورة على معرفة ربها</h3>
                <Ayah>وَنَفْسٍ وَمَا سَوَّاهَا</Ayah>
                <p>خلقها الله سوية على الفطرة، فهي تعرف طريق ربها.</p>
              </div>
            </li>
            <li>
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle cx="60" cy="60" r="46" fill="#f9cf7c" />
                <path d="M60 14a46 46 0 0 1 0 92Z" fill="#16303d" />
              </svg>
              <div>
                <h3>قابلة للخير والشر</h3>
                <Ayah>فَأَلْهَمَهَا فُجُورَهَا وَتَقْوَاهَا</Ayah>
                <p>والعبد يختار، وعلى اختياره يكون الحساب.</p>
              </div>
            </li>
            <li>
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle cx="42" cy="46" r="32" fill="#f9cf7c" />
                <circle cx="78" cy="76" r="32" fill="#16303d" />
                <path d="M84 56a21 21 0 1 0 14 27 17 17 0 1 1-14-27Z" fill="#f4efdc" />
              </svg>
              <div>
                <h3>فيها التباين والتقابل</h3>
                <p>الصفة وعكسها، كالشمس والقمر والليل والنهار. ومعرفة الضد توضح ضده.</p>
              </div>
            </li>
            <li>
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <clipPath id="nafs-disc">
                  <circle cx="60" cy="60" r="46" />
                </clipPath>
                <circle cx="60" cy="60" r="46" fill="#f9cf7c" />
                <g clipPath="url(#nafs-disc)">
                  <circle className={own.shade} cx="60" cy="60" r="50" fill="#16303d" />
                </g>
              </svg>
              <div>
                <h3>تزيد وتنقص</h3>
                <p>ذُكر الليل والنهار، وهما يتعاقبان. والنفس كذلك لا تستوي على حال واحدة، بل تزيد وتنقص.</p>
              </div>
            </li>
          </ol>
        </div>
      </section>

      <section className={own.waysSection} aria-labelledby="ways">
        <div className={styles.inner}>
          <Heading id="ways" pages="سبع طرق مستنبطة من السورة">
            كيف أزكي نفسي؟
          </Heading>
          <Ways />
        </div>
      </section>

      <section className={own.thamud} aria-labelledby="thamud">
        <div className={styles.inner}>
          <Heading id="thamud" pages="الآيات ١١ إلى ١٥">
            لماذا قصة ثمود؟
          </Heading>
          <p className={styles.lead}>مثال حيّ على من أبى أن يتزكى.</p>
          <Ayah source="الإسراء: ٥٩">وَآتَيْنَا ثَمُودَ النَّاقَةَ مُبْصِرَةً فَظَلَمُوا بِهَا</Ayah>
          <p>
            <b>الآية واضحة:</b> رأوا الناقة بأعينهم، فلم تنقصهم الأدلة. المشكلة كانت في القرار الداخلي، فهناك من يأبى أن يتزكى.
          </p>
          <p>
            <b>الفعل شديد:</b> كذّبوا رسولهم وقتلوا الناقة.
          </p>
        </div>
        <Ruins />
        <div className={`${styles.inner} ${own.leveled}`}>
          <Ayah>فَدَمْدَمَ عَلَيْهِمْ رَبُّهُم بِذَنبِهِمْ فَسَوَّاهَا</Ayah>
          <p>
            <b>العقاب شديد:</b> فسُوّيت بهم الأرض.
          </p>
          <p className={own.moral}>فساد الباطن هو أصل فساد الظاهر، فإذا صلح القلب صلح الجسد كله.</p>
        </div>
      </section>

      <section aria-labelledby="letters">
        <div className={own.high}>
          <div className={styles.inner}>
            <h2 id="letters">من اللطائف: «على» و«في»</h2>
            <p className={own.letter} aria-hidden="true">
              على
            </p>
            <p>
              <b>«على»</b> للعلو والسمو، مع طريق الحق
            </p>
            <Ayah source="البقرة: ٥">أُولَٰئِكَ عَلَىٰ هُدًى مِّن رَّبِّهِمْ</Ayah>
          </div>
        </div>
        <div className={own.low}>
          <div className={styles.inner}>
            <p className={own.letter} aria-hidden="true">
              في
            </p>
            <p>
              <b>«في»</b> للهبوط والانغماس، مع الضلال
            </p>
            <Ayah source="التوبة: ٤٥">فَهُمْ فِي رَيْبِهِمْ يَتَرَدَّدُونَ</Ayah>
          </div>
        </div>
      </section>

      <section className={own.close} aria-label="الخاتمة">
        <div className={styles.inner}>
          <p>وهو المعنى نفسه في السورة:</p>
          <p className={own.closing}>التزكية ترفع، والتدسية تهبط.</p>
          <Link className={styles.end} href="/majlis/monday" transitionTypes={["nav-back"]}>
            الرجوع لمجلس الاثنين
          </Link>
          <Link className={styles.endQuiet} href="/majlis/monday/know-yourself/1" transitionTypes={["nav-back"]}>
            مراجعة المجلس الأول
          </Link>
        </div>
      </section>
    </main>
  );
}
