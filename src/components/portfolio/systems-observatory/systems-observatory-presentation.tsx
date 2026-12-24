"use client";

import Link from "next/link";

import { LazyMedia } from "@/components/portfolio/media/lazy-media";
import {
  AnnotationControl,
  MicroSystemNode,
  useObservatoryAnnotations,
} from "@/components/portfolio/systems-observatory/systems-observatory-annotations";
import {
  getObservatoryTabId,
  OBSERVATORY_PANEL_ID,
  type ObservatoryDirection,
} from "@/components/portfolio/systems-observatory/systems-observatory-navigation";
import { getTechnologyInsight } from "@/components/portfolio/systems-observatory/systems-observatory-insights";
import { SystemNavigator } from "@/components/portfolio/systems-observatory/systems-observatory-project-navigation";
import type { ObservatoryProjectView } from "@/components/portfolio/systems-observatory/systems-observatory.config";
import { useObservatoryMediaInteraction } from "@/components/portfolio/systems-observatory/use-observatory-media-interaction";
import styles from "@/styles/portfolio/systems-observatory.module.scss";

interface ObservatoryPanelProps {
  projects: ObservatoryProjectView[];
  project: ObservatoryProjectView;
  reducedMotion: boolean;
  gestureHintVisible: boolean;
  onSelectProject: (project: ObservatoryProjectView) => void;
  onNavigateProject: (direction: ObservatoryDirection) => void;
}

/** The rest of the stack is on the case study. */
const VISIBLE_TECH_COUNT = 6;

function sequenceNumber(index: number): string {
  return String(index + 1).padStart(2, "0");
}

export function ObservatoryHeader({
  shownCount,
  totalCount,
}: {
  shownCount: number;
  totalCount: number;
}) {
  return (
    <header className={styles.header} data-observatory-entrance>
      <p className={styles.eyebrow}>
        Selected work / {shownCount} of {totalCount} systems
      </p>
      <h2 id="systems-observatory-heading" className={styles.sectionTitle}>
        Projects
      </h2>
      {/* Kept in the tree for future reuse; visually hidden on every breakpoint. */}
      <div className={styles.headingGrid} hidden aria-hidden="true">
        <p className={styles.heading}>
          <span>I don&apos;t just build products.</span>
          <span>I own the systems behind them.</span>
        </p>
        <p className={styles.introduction}>
          From founder-built products to high-pressure production platforms and
          connected machines, these systems show how I think, build, ship, and operate
          beyond the feature level.
        </p>
      </div>
    </header>
  );
}

function ProjectMedia({
  project,
  reducedMotion,
  gestureHintVisible,
  onNavigateProject,
}: {
  project: ObservatoryProjectView;
  reducedMotion: boolean;
  gestureHintVisible: boolean;
  onNavigateProject: (direction: ObservatoryDirection) => void;
}) {
  const { surfaceRef, ...mediaInteractionHandlers } = useObservatoryMediaInteraction({
    projectSlug: project.slug,
    reducedMotion,
    onNavigate: onNavigateProject,
  });

  return (
    <div className={styles.mediaColumn} data-observatory-cover>
      <div
        ref={surfaceRef}
        className={styles.mediaInteractionSurface}
        data-observatory-swipe-surface
        {...mediaInteractionHandlers}
      >
        <div className={styles.frameDepth} aria-hidden="true" />
        <div className={styles.mediaFrame}>
          <div className={styles.registrationMarks} aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
          <LazyMedia
            key={project.cover.src}
            src={project.cover.src}
            alt={project.cover.alt}
            fill
            preload
            sizes="(max-width: 1080px) calc(100vw - 2rem), min(63vw, 960px)"
            className={styles.cover}
            draggable={false}
          />
        </div>
        <span className={styles.dragDirectionPrevious} aria-hidden="true">PREVIOUS</span>
        <span className={styles.dragDirectionNext} aria-hidden="true">NEXT</span>
        {gestureHintVisible && !reducedMotion ? (
          <span className={styles.gestureHint} aria-hidden="true">
            <span className={styles.dragHint}>DRAG TO EXPLORE</span>
            <span className={styles.swipeHint}>SWIPE TO EXPLORE</span>
          </span>
        ) : null}
      </div>
      {project.cover.caption ? (
        <p className={styles.coverCaption}>{project.cover.caption}</p>
      ) : null}
    </div>
  );
}

type ObservatoryAnnotationController = ReturnType<typeof useObservatoryAnnotations>;

function ProjectResults({ project }: { project: ObservatoryProjectView }) {
  if (project.results.length === 0) return null;
  return (
    <ul
      className={styles.evidenceMoment}
      aria-label="Results"
      data-observatory-evidence
      data-single={project.results.length === 1 ? "true" : "false"}
    >
      {project.results.map(({ value, label }) => (
        <li key={label}>
          <strong className={styles.evidenceValue}>{value}</strong>{" "}
          <span className={styles.evidenceLabel}>{label}</span>
        </li>
      ))}
    </ul>
  );
}

function ProjectStack({
  project,
  annotationController,
}: {
  project: ObservatoryProjectView;
  annotationController: ObservatoryAnnotationController;
}) {
  return (
    <ul
      className={styles.technologyLine}
      aria-label="Main technologies"
      data-observatory-technology-line
    >
      {project.tech.slice(0, VISIBLE_TECH_COUNT).map((technology, index) => {
        const insight = getTechnologyInsight(project.slug, technology);
        return (
          <li key={technology}>
            {insight ? (
              <AnnotationControl
                id={`observatory-tech-${project.slug}-${index}`}
                eyebrow="Tech note"
                title={technology}
                content={insight.sentence}
                controller={annotationController}
              >
                <MicroSystemNode category={insight.category} />
                <span>{technology}</span>
              </AnnotationControl>
            ) : (
              <span className={styles.technologyLabel}>
                <MicroSystemNode />
                <span>{technology}</span>
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function ProjectActions({ project }: { project: ObservatoryProjectView }) {
  return (
    <div className={styles.actions}>
      <Link
        className={styles.caseStudyLink}
        href={`/projects/${project.slug}`}
        prefetch={false}
        aria-label={`Read the case study: ${project.name}`}
      >
        Read the case study
      </Link>
      {project.visitLinks.map(({ href, label }) => (
        <a
          key={href}
          className={styles.externalLink}
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={`${label}: ${project.name} (opens in a new tab)`}
        >
          {label} <span aria-hidden="true">&#8599;</span>
        </a>
      ))}
    </div>
  );
}

function ProjectNarrative({
  project,
  annotationController,
}: {
  project: ObservatoryProjectView;
  annotationController: ObservatoryAnnotationController;
}) {
  return (
    <article className={styles.narrative} data-observatory-narrative>
      <h3 className={styles.projectTitle}>
        <Link href={`/projects/${project.slug}`} prefetch={false}>
          {project.name}
        </Link>
      </h3>
      <p className={styles.storyAngle} data-observatory-story>
        {project.summary}
      </p>
      {project.statement ? (
        <blockquote className={styles.statement}>{project.statement}</blockquote>
      ) : null}
      <ProjectResults project={project} />
      <p className={styles.myPart}>
        <span>My part</span> {project.myPart}
      </p>
      <ProjectStack project={project} annotationController={annotationController} />
      <ProjectActions project={project} />
      <p className={styles.statusLine}>
        <span>
          {project.statusNote
            ? `${project.status}. ${project.statusNote}`
            : project.status}
        </span>
        <span aria-hidden="true" className={styles.statusDivider} />
        <span>{project.ownership}</span>
      </p>
    </article>
  );
}

function ActiveProjectStage({
  projects,
  project,
  reducedMotion,
  gestureHintVisible,
  onNavigateProject,
  annotationController,
}: {
  projects: ObservatoryProjectView[];
  project: ObservatoryProjectView;
  reducedMotion: boolean;
  gestureHintVisible: boolean;
  onNavigateProject: (direction: ObservatoryDirection) => void;
  annotationController: ObservatoryAnnotationController;
}) {
  const projectIndex = projects.findIndex(({ slug }) => slug === project.slug);

  return (
    <div
      id={OBSERVATORY_PANEL_ID}
      role="tabpanel"
      aria-labelledby={getObservatoryTabId(project.slug)}
      className={styles.stage}
      data-accent={project.accent}
      data-active-project-stage
      data-project={project.slug}
      data-observatory-entrance
    >
      <div className={styles.ambientLight} aria-hidden="true" />
      <span className={styles.ghostIndex} aria-hidden="true" data-observatory-ghost>
        {sequenceNumber(projectIndex)}
      </span>
      <div className={styles.stageHeader}>
        <p className={styles.projectMeta}>
          <span>{sequenceNumber(projectIndex)}</span>
          <span>{project.systemType}</span>
        </p>
      </div>
      <div className={styles.stageComposition}>
        <ProjectMedia
          project={project}
          reducedMotion={reducedMotion}
          gestureHintVisible={gestureHintVisible}
          onNavigateProject={onNavigateProject}
        />
        <ProjectNarrative
          key={project.slug}
          project={project}
          annotationController={annotationController}
        />
      </div>
    </div>
  );
}

export function ObservatoryPanel({
  projects,
  project,
  reducedMotion,
  gestureHintVisible,
  onSelectProject,
  onNavigateProject,
}: ObservatoryPanelProps) {
  const annotationController = useObservatoryAnnotations({
    scopeKey: project.slug,
    reducedMotion,
  });

  const selectProject = (nextProject: ObservatoryProjectView) => {
    annotationController.close();
    onSelectProject(nextProject);
  };

  const navigateProject = (direction: ObservatoryDirection) => {
    annotationController.close();
    onNavigateProject(direction);
  };

  const position = projects.findIndex(({ slug }) => slug === project.slug) + 1;

  return (
    <div className={styles.panelRegion} data-accent={project.accent}>
      <SystemNavigator
        projects={projects}
        activeProject={project}
        reducedMotion={reducedMotion}
        onSelectProject={selectProject}
      />
      <p className={styles.visuallyHidden} aria-live="polite" aria-atomic="true">
        {`Project ${position} of ${projects.length}: ${project.name}`}
      </p>
      <ActiveProjectStage
        projects={projects}
        project={project}
        reducedMotion={reducedMotion}
        gestureHintVisible={gestureHintVisible}
        onNavigateProject={navigateProject}
        annotationController={annotationController}
      />
    </div>
  );
}
