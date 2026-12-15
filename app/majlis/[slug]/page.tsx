import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { CompactHeader } from "@/components/CompactHeader";
import { MajlisInfo } from "@/components/MajlisInfo";
import { PageFrame } from "@/components/PageFrame";
import { PreviousSessions } from "@/components/PreviousSessions";
import { getMajlis, majlisList, majlisPath } from "@/data/majlis";

export const dynamicParams = false;

interface MajlisPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return majlisList.map((majlis) => ({ slug: majlis.slug }));
}

export async function generateMetadata({ params }: MajlisPageProps): Promise<Metadata> {
  const { slug } = await params;
  const majlis = getMajlis(slug);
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
  const majlis = getMajlis(slug);
  if (!majlis) notFound();

  return (
    <PageFrame>
      <CompactHeader title={majlis.title} />
      <BackLink />
      <MajlisInfo majlis={majlis} />
      <PreviousSessions sessions={majlis.sessions} />
    </PageFrame>
  );
}
