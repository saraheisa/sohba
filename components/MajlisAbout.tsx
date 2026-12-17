import { ActionLink } from "@/components/ActionLink";
import { WelcomeCard } from "@/components/WelcomeCard";
import type { Majlis } from "@/data/majlis";

export function MajlisAbout({ majlis }: { majlis: Majlis }) {
  if (!majlis.about?.length && !majlis.links?.length && !majlis.audience) return null;

  return (
    <WelcomeCard note={majlis.audience}>
      {majlis.about?.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      {majlis.links?.map((link) => (
        <ActionLink key={link.href} href={link.href} variant="quiet">
          {link.label}
        </ActionLink>
      ))}
    </WelcomeCard>
  );
}
