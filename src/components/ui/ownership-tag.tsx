import type { ProjectOwnershipLabel } from "@/types/portfolio-ui";
import styles from "@/styles/ui/tags.module.scss";

export function OwnershipTag({ ownership }: { ownership: ProjectOwnershipLabel }) {
  return <span className={styles.ownership}>{ownership}</span>;
}
