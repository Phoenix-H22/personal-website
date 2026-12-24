import type { EducationEntry } from "@/content/education";
import { PortfolioChapter } from "@/components/concept-v3-rebuild/chapters/portfolio-chapter";
import { ChapterMarker } from "@/components/concept-v3-rebuild/chapters/chapter-marker";
import { EducationRoute } from "./education-route";
import chapStyles from "@/styles/concept-v3-rebuild/chapters.module.scss";
import styles from "@/styles/concept-v3-rebuild/origin.module.scss";

interface OriginChapterProps {
  education: EducationEntry[];
}

export function OriginChapter({ education }: OriginChapterProps) {
  return (
    <PortfolioChapter
      id="education"
      variant="origin"
      aria-labelledby="origin-heading"
    >
      <div className={styles.originContent}>
        <div className={styles.originIntro}>
          <ChapterMarker label="Education" headingId="origin-heading" />
          <p className={styles.originStatement}>
            Where the engineering mindset started.
          </p>
          <p className={chapStyles.subheading}>
            I went from a STEM school, with its focus on science and
            problem-solving, to a degree in computers and artificial
            intelligence.
          </p>
        </div>

        <div className={styles.origin}>
          <EducationRoute entries={education} />
        </div>
      </div>
    </PortfolioChapter>
  );
}
