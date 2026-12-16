import { ActionLink } from "@/components/ActionLink";
import { GuideFold } from "@/components/GuideFold";
import type { GuideGroup as GuideGroupData } from "@/data/welcome";
import styles from "./GuideGroup.module.css";

export function GuideGroup({ group }: { group: GuideGroupData }) {
  return (
    <section className={styles.group} id={group.id} aria-labelledby={`${group.id}-title`}>
      <h3 className={styles.title} id={`${group.id}-title`}>
        {group.title}
      </h3>
      <p className={styles.description}>{group.description}</p>
      {group.folds.map((fold) => (
        <GuideFold key={fold.title} title={fold.title} points={fold.points} />
      ))}
      {/* <ActionLink href={group.href}>{group.actionLabel}</ActionLink> */}
    </section>
  );
}
