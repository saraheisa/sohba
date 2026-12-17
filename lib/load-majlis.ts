import { getMajlisSummary, type Majlis, type MajlisDetail } from "@/data/majlis";

const details: Record<string, () => Promise<{ detail: MajlisDetail }>> = {
  monday: () => import("@/data/councils/monday"),
  tuesday: () => import("@/data/councils/tuesday"),
  wednesday: () => import("@/data/councils/wednesday"),
  thursday: () => import("@/data/councils/thursday"),
};

export async function loadMajlis(slug: string): Promise<Majlis | undefined> {
  const summary = getMajlisSummary(slug);
  const loadDetail = details[slug];
  if (!summary || !loadDetail) return undefined;

  const { detail } = await loadDetail();
  return { ...summary, ...detail };
}
