import type { ProjectStatusLabel } from "@/types/portfolio-ui";
import styles from "@/styles/ui/tags.module.scss";

interface StatusTagProps {
  status: ProjectStatusLabel;
  /** For example "Private internal tool". */
  note?: string;
}

export function StatusTag({ status, note }: StatusTagProps) {
  return (
    <span className={styles.status}>
      <span className={styles.mark} data-status={status} aria-hidden="true" />
      <span>{note ? `${status}. ${note}` : status}</span>
    </span>
  );
}
