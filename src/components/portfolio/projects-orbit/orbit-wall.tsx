"use client";

import {
  ORBIT_COUNTS,
  isFounderBuilt,
  type OrbitSystem,
} from "@/lib/portfolio/projects/orbit-systems";
import { projectPath } from "@/lib/portfolio/projects/project-routes";
import { LazyMedia } from "@/components/portfolio/media/lazy-media";
import {
  hoverHandlers,
  onPlainClick,
  projectNumber,
  statusTone,
  tileId,
} from "@/components/portfolio/projects-orbit/orbit-utils";
import styles from "@/styles/portfolio/projects-orbit.module.scss";

interface OrbitWallProps {
  systems: readonly OrbitSystem[];
  /** The project the visitor points at. The sweep never lights a tile. */
  hoverSlug: string | null;
  onOpen: (slug: string) => void;
  onHover: (slug: string | null) => void;
  onShowAll: () => void;
}

/** CCTV-style "monitor wall": every visible project as a picture tile. */
export function OrbitWall({
  systems,
  hoverSlug,
  onOpen,
  onHover,
  onShowAll,
}: OrbitWallProps) {
  const { total } = ORBIT_COUNTS;
  return (
    <section className={styles.wallSection} aria-label="Project list">
      <div className={styles.wallHead}>
        <p role="status">
          {systems.length === total
            ? `All ${total} projects`
            : `${systems.length} of ${total} projects`}
        </p>
        <span className={styles.line} aria-hidden="true" />
        <p>Open one for its case study</p>
      </div>
      {systems.length === 0 ? (
        <div className={styles.empty}>
          <p>No projects match these filters.</p>
          <button type="button" className={styles.showAll} onClick={onShowAll}>
            Show all
          </button>
        </div>
      ) : (
        <ul className={styles.wall}>
          {systems.map((system) => (
            <li key={system.slug}>
              <a
                id={tileId(system.slug)}
                href={projectPath(system.slug)}
                className={styles.tile}
                data-active={hoverSlug === system.slug}
                onClick={onPlainClick(() => onOpen(system.slug))}
                onFocus={(event) => {
                  if (event.currentTarget.matches(":focus-visible")) onHover(system.slug);
                }}
                onBlur={() => onHover(null)}
                {...hoverHandlers(system.slug, onHover)}
              >
                <span className={styles.screen}>
                  <span className={styles.screenCover}>
                    <LazyMedia
                      src={system.thumb.src}
                      alt=""
                      fill
                      sizes="(max-width: 700px) 45vw, 17rem"
                      loading="lazy"
                    />
                  </span>
                  <span className={styles.screenScan} aria-hidden="true" />
                  <span className={styles.screenVignette} aria-hidden="true" />
                  <span className={styles.screenHeader}>
                    <span
                      className={styles.led}
                      data-tone={statusTone(system)}
                      data-founder={isFounderBuilt(system)}
                      aria-hidden="true"
                    />
                    <span aria-hidden="true">{projectNumber(system.slug)}</span>
                    <span className={styles.screenTag} data-tone={statusTone(system)}>
                      {system.status}
                    </span>
                  </span>
                  <span className={styles.screenName}>{system.name}</span>
                  <span className={styles.bracketTL} aria-hidden="true" />
                  <span className={styles.bracketBR} aria-hidden="true" />
                </span>{" "}
                <span className={styles.tileSummary}>{system.summary}</span>{" "}
                <span className={styles.tileOwner} data-founder={isFounderBuilt(system)}>
                  {system.ownership}
                  {system.statusNote ? `. ${system.statusNote}` : null}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
