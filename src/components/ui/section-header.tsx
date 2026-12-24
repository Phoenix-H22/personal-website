import type { ReactNode } from "react";

import styles from "@/styles/ui/section-header.module.scss";

interface SectionHeaderProps {
  /** Goes on the heading. Point the section's `aria-labelledby` at it. */
  id: string;
  title: string;
  lead?: ReactNode;
  as?: "h1" | "h2";
  action?: ReactNode;
}

export function SectionHeader({ id, title, lead, as: Heading = "h2", action }: SectionHeaderProps) {
  return (
    <div className={styles.header}>
      <div className={styles.text}>
        <Heading id={id} className={Heading === "h1" ? styles.page : styles.section}>
          {title}
        </Heading>
        {lead ? <p className={styles.lead}>{lead}</p> : null}
      </div>
      {action ? <div>{action}</div> : null}
    </div>
  );
}
