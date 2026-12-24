"use client";

import { useRef } from "react";

import { LazyMedia } from "@/components/portfolio/media/lazy-media";
import { architecturePicture } from "@/lib/portfolio/projects/orbit-dossiers";
import type { OrbitSystem } from "@/lib/portfolio/projects/orbit-systems";
import type { ArchitectureStep } from "@/types/portfolio-ui";
import styles from "@/styles/portfolio/projects-orbit.module.scss";

const PICTURE_SIZE = { width: 1600, height: 900 } as const;

const OWNER_NOTES = {
  mine: null,
  team: "Built with the team",
  other: "Built by others",
} as const;

interface OrbitArchitectureProps {
  system: OrbitSystem;
  steps: readonly ArchitectureStep[];
}

/** The architecture picture, which opens at full size, and the same flow in words. */
export function OrbitArchitecture({ system, steps }: OrbitArchitectureProps) {
  const viewerRef = useRef<HTMLDialogElement>(null);
  const picture = architecturePicture(system.slug);
  const alt = `Architecture diagram of ${system.name}. The steps are listed below it.`;

  return (
    <section>
      <h2 className={styles.archHead}>
        <span>System architecture</span>
        <span className={styles.line} aria-hidden="true" />
      </h2>
      {picture ? (
        <>
          <button
            type="button"
            className={styles.archFrame}
            aria-haspopup="dialog"
            onClick={() => viewerRef.current?.showModal()}
          >
            <LazyMedia
              {...PICTURE_SIZE}
              src={picture}
              alt={alt}
              sizes="(max-width: 64rem) 100vw, 60rem"
              className={styles.archImage}
              loading="lazy"
            />
            <span className={styles.archOpen}>Open larger</span>
          </button>
          <dialog
            ref={viewerRef}
            className={styles.archViewer}
            aria-label={`${system.name} architecture, full size`}
            onClick={(event) => {
              if (event.target === event.currentTarget) viewerRef.current?.close();
            }}
          >
            <div className={styles.archViewerBar}>
              <p>Scroll to move around the picture</p>
              <button
                type="button"
                className={styles.dialogClose}
                onClick={() => viewerRef.current?.close()}
              >
                Close ✕
              </button>
            </div>
            <div
              className={styles.archViewerBody}
              role="region"
              aria-label="Architecture picture"
              tabIndex={0}
            >
              <LazyMedia
                {...PICTURE_SIZE}
                src={picture}
                alt={alt}
                sizes="1600px"
                className={styles.archImage}
                loading="lazy"
              />
            </div>
          </dialog>
        </>
      ) : null}
      <ol className={styles.factGrid}>
        {steps.map(({ id, label, detail, owner = "mine" }, index) => (
          <li key={id} className={styles.factCell}>
            <p className={styles.stepNumber} aria-hidden="true">
              {index + 1}
            </p>
            <p className={styles.stepLabel}>{label}</p>
            {detail ? <p className={styles.stepDetail}>{detail}</p> : null}
            {OWNER_NOTES[owner] ? (
              <p className={styles.stepOwner}>{OWNER_NOTES[owner]}</p>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
