"use client";

import Link from "next/link";

import {
  ORBIT_COUNTS,
  getOrbitSystemBySlug,
} from "@/lib/portfolio/projects/orbit-systems";
import { RECRUITER_PROFILE } from "@/lib/portfolio/recruiter-profile";
import { OrbitNav } from "@/components/portfolio/projects-orbit/orbit-nav";
import { OrbitFilters } from "@/components/portfolio/projects-orbit/orbit-filters";
import { OrbitMap } from "@/components/portfolio/projects-orbit/orbit-map";
import { OrbitDossier } from "@/components/portfolio/projects-orbit/orbit-dossier";
import { OrbitWall } from "@/components/portfolio/projects-orbit/orbit-wall";
import { useProjectsOrbit } from "@/components/portfolio/projects-orbit/use-projects-orbit";
import styles from "@/styles/portfolio/projects-orbit.module.scss";

/** The results of one project, each labelled with the project it belongs to. */
function namedResults(slug: string) {
  const system = getOrbitSystemBySlug(slug);
  if (!system) return [];
  return system.results.map(({ value, label }) => ({
    value,
    label: `${system.name} ${label}`,
  }));
}

const FIGURES = [
  {
    value: String(ORBIT_COUNTS.total),
    label: `Systems built, ${ORBIT_COUNTS.live} live today`,
  },
  { value: String(ORBIT_COUNTS.own), label: "My own products" },
  ...namedResults("warqah-store"),
  ...namedResults("nabd"),
];

/**
 * Projects Orbit: the radar map and the monitor wall at `/projects`, with a case
 * study opened over them. It lives in the route layout, so the server renders
 * the open case study for a direct visit too.
 */
export function ProjectsOrbit() {
  const orbit = useProjectsOrbit();
  const { systems, hoverSlug, openSystem, nextSystem } = orbit;
  const covered = openSystem !== null;
  // The open case study owns the only h1.
  const PageTitle = covered ? "p" : "h1";

  return (
    <div className={styles.page} data-covered={covered}>
      <div className={styles.ambient} aria-hidden="true">
        <span className={styles.ambientGlow} />
        <span className={styles.ambientGrid} />
      </div>

      <div inert={covered}>
        <OrbitNav />
      </div>

      <main id="main-content" tabIndex={-1}>
        <div className={styles.shell} inert={covered}>
          <header className={styles.header}>
            <PageTitle className={styles.title}>Projects</PageTitle>
            <p className={styles.intro}>
              Work by {RECRUITER_PROFILE.name}, software engineer. Open a project to see
              the problem, my part and how it works.
            </p>
          </header>

          <dl className={styles.telemetry} aria-label="Results in numbers">
            {FIGURES.map(({ value, label }) => (
              <div key={label} className={styles.telemetryStat}>
                <dt className={styles.statLabel}>{label}</dt>
                <dd className={styles.statValue}>{value}</dd>
              </div>
            ))}
          </dl>

          <OrbitFilters
            domainChips={orbit.domainChips}
            ownerChips={orbit.ownerChips}
            onDomainChange={orbit.setDomain}
            onOwnerChange={orbit.setOwner}
          />

          {/* The wall is first here and on phones. From 78rem the map sits on its left. */}
          <div className={styles.mapRow}>
            <OrbitWall
              systems={systems}
              hoverSlug={hoverSlug}
              onOpen={orbit.openDossier}
              onHover={orbit.setHover}
              onShowAll={orbit.showAll}
            />
            <OrbitMap
              systems={systems}
              hoverSlug={hoverSlug}
              covered={covered}
              onOpen={orbit.openDossier}
              onHover={orbit.setHover}
            />
          </div>

          <footer className={styles.footer}>
            <span>
              {ORBIT_COUNTS.total} systems built, {ORBIT_COUNTS.live} live today
            </span>
            <Link href="/">{RECRUITER_PROFILE.name}, Software Engineer</Link>
          </footer>
        </div>

        {openSystem && nextSystem ? (
          <OrbitDossier
            system={openSystem}
            nextSystem={nextSystem}
            onClose={orbit.closeDossier}
            onNext={orbit.showProject}
          />
        ) : null}
      </main>
    </div>
  );
}
