import Link from "next/link";

import { SystemsObservatoryExperience } from "@/components/portfolio/systems-observatory/systems-observatory-experience";
import { buildObservatoryProjects } from "@/components/portfolio/systems-observatory/systems-observatory.config";
import { ORBIT_COUNTS } from "@/lib/portfolio/projects/orbit-systems";
import styles from "@/styles/portfolio/systems-observatory.module.scss";

export function SystemsObservatorySection() {
  return (
    <>
      <SystemsObservatoryExperience
        projects={buildObservatoryProjects()}
        totalCount={ORBIT_COUNTS.total}
      />
      <aside className={styles.ledgerTransition} aria-label="All projects">
        <div>
          <p>
            All projects / {ORBIT_COUNTS.total} systems, {ORBIT_COUNTS.live} live today
          </p>
          <span>
            Every project I worked on, with my part, the stack and the case study.
          </span>
        </div>
        <Link href="/projects" prefetch={false}>
          View all projects <span aria-hidden="true">→</span>
        </Link>
      </aside>
    </>
  );
}
