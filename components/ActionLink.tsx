import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./ActionLink.module.css";

export function ActionLink({
  href,
  children,
  variant = "primary",
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "quiet";
}) {
  const className = variant === "primary" ? styles.primary : styles.quiet;

  if (href.startsWith("/")) {
    return (
      <Link className={className} href={href} transitionTypes={["nav-back"]}>
        {children}
      </Link>
    );
  }

  return (
    <a className={className} href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}
