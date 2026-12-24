import styles from "@/styles/concept-v3-rebuild/chapters.module.scss";

interface ChapterMarkerProps {
  label: string;
  index?: string;
  /** Renders the label as the section's h2 with this id. */
  headingId?: string;
}

export function ChapterMarker({ label, index, headingId }: ChapterMarkerProps) {
  return (
    <div className={styles.marker}>
      <span className={styles.markerPulse} aria-hidden="true" />
      {index ? (
        <span className={styles.markerIndex} aria-hidden="true">
          {index}
        </span>
      ) : null}
      {headingId ? (
        <h2 id={headingId} className={styles.heading}>
          {label}
        </h2>
      ) : (
        <span className={styles.markerLabel}>{label}</span>
      )}
    </div>
  );
}
