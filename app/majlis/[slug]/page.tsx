import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { CompactHeader } from "@/components/CompactHeader";
import { MajlisAbout } from "@/components/MajlisAbout";
import { MajlisInfo } from "@/components/MajlisInfo";
import { PageFrame } from "@/components/PageFrame";
import { PreviousSessions } from "@/components/PreviousSessions";
import { SeriesCard } from "@/components/series/SeriesCard";
import { majlisCatalog, majlisPath } from "@/data/majlis";
import { loadMajlis } from "@/lib/load-majlis";

export const dynamicParams = false;

interface MajlisPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return majlisCatalog.map((majlis) => ({ slug: majlis.slug }));
}

export async function generateMetadata({ params }: MajlisPageProps): Promise<Metadata> {
  const { slug } = await params;
  const majlis = await loadMajlis(slug);
  if (!majlis) return {};

  const description = `${majlis.theme}. ${majlis.host}`;
  const path = majlisPath(majlis.slug);

  return {
    title: `${majlis.title} | صُحبة`,
    description,
    alternates: { canonical: path },
    openGraph: { title: `${majlis.title} | صُحبة`, description, url: path },
  };
}

export default async function MajlisPage({ params }: MajlisPageProps) {
  const { slug } = await params;
  const majlis = await loadMajlis(slug);
  if (!majlis) notFound();

  return (
    <PageFrame>
      <CompactHeader title={majlis.title} />
      <BackLink />
      <MajlisInfo majlis={majlis} />
      <MajlisAbout majlis={majlis} />
      {majlis.series && <SeriesCard series={majlis.series} />}
      <PreviousSessions
        sessions={majlis.sessions}
        heading={majlis.sessionsHeading}
        order={majlis.sessionsOrder}
      />
    </PageFrame>
  );
}
