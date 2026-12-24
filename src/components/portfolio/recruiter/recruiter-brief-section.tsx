import { getBriefChapters } from "@/components/portfolio/recruiter/recruiter-brief-chapters";
import { RecruiterBriefDialog } from "@/components/portfolio/recruiter/recruiter-brief-dialog";
import { getProjectBySlug } from "@/lib/portfolio/projects";
import {
  isFounderBuilt,
  ORBIT_COUNTS,
  ORBIT_SYSTEMS,
} from "@/lib/portfolio/projects/orbit-systems";
import styles from "@/styles/portfolio/recruiter-experience.module.scss";

const CHAPTERS = getBriefChapters({
  total: ORBIT_COUNTS.total,
  live: ORBIT_COUNTS.live,
  ownProducts: ORBIT_SYSTEMS.filter(isFounderBuilt).map((system) => system.name),
});

export async function RecruiterBriefSection() {
  const [warqah, nabd] = await Promise.all([
    getProjectBySlug("warqah-store"),
    getProjectBySlug("nabd"),
  ]);
  if (!warqah || !nabd) {
    throw new Error("The brief needs the Warqah Store and NABD figures");
  }
  const proofPoints = [
    // Sales and orders.
    ...warqah.verifiedMetrics.slice(0, 2).map((metric) => ({
      ...metric,
      project: warqah.title,
    })),
    { ...nabd.verifiedMetrics[0], project: nabd.title },
  ];

  return (
    <section
      id="recruiter-brief"
      className={styles.briefRail}
      aria-label="60-second brief"
    >
      <div>
        <p>SHORT ON TIME?</p>
        <span>Who I am, what I built, the numbers, my stack and how to reach me.</span>
      </div>
      <RecruiterBriefDialog chapters={CHAPTERS} proofPoints={proofPoints} />
    </section>
  );
}
