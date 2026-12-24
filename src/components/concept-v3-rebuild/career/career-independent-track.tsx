import type { ExperienceEntry } from "@/content/experience";
import { CompanyLogoFrame } from "@/components/concept-v3-rebuild/shared/company-logo-frame";
import { formatDateRange } from "./format";
import styles from "@/styles/concept-v3-rebuild/career-reel.module.scss";

interface CareerIndependentTrackProps {
  entries: ExperienceEntry[];
  selectedId: string;
  path: "main" | "independent";
  onSelect: (id: string) => void;
  registerNode: (id: string, el: HTMLButtonElement | null) => void;
}

export function CareerIndependentTrack({
  entries,
  selectedId,
  path,
  onSelect,
  registerNode,
}: CareerIndependentTrackProps) {
  return (
    <div className={styles.indieCompact} data-independent-reel>
      {/* Hidden from assistive tech: it sits inside the tab list, and the tab
          itself already says "Freelance Software Engineer". */}
      <p className={styles.indieHeading} aria-hidden="true">
        Freelance
      </p>
      <div className={styles.indieLinks}>
        {entries.map((entry) => {
          const selected = path === "independent" && entry.id === selectedId;
          const period = formatDateRange(
            entry.startDate,
            entry.endDate,
            entry.isCurrent,
          );
          return (
            <button
              key={entry.id}
              ref={(el) => registerNode(entry.id, el)}
              type="button"
              role="tab"
              id={`career-node-${entry.id}`}
              aria-selected={selected}
              aria-controls="career-story-panel"
              tabIndex={selected ? 0 : -1}
              className={[
                styles.indieChip,
                selected ? styles.indieChipActive : "",
              ]
                .filter(Boolean)
                .join(" ")}
              data-company-node={entry.id}
              data-track="independent"
              onClick={() => onSelect(entry.id)}
            >
              <CompanyLogoFrame
                logo={entry.logo}
                company={entry.company}
                companyShortName={entry.companyShortName}
                size="sm"
                decorative
              />
              <span className={styles.indieChipName}>
                {entry.companyShortName ?? entry.company}
              </span>
              <span className={styles.srOnly}>{entry.role}, {period}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
