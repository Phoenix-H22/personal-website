"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";

import {
  alignObservatoryRailNode,
  formatObservatoryPosition,
  getNavigationTargetIndex,
  getObservatoryTabId,
  OBSERVATORY_PANEL_ID,
} from "@/components/portfolio/systems-observatory/systems-observatory-navigation";
import type { ObservatoryProjectView } from "@/components/portfolio/systems-observatory/systems-observatory.config";
import styles from "@/styles/portfolio/systems-observatory.module.scss";

interface SystemNavigatorProps {
  projects: ObservatoryProjectView[];
  activeProject: ObservatoryProjectView;
  reducedMotion: boolean;
  onSelectProject: (project: ObservatoryProjectView) => void;
}

const VERTICAL_ARROWS = new Set(["ArrowUp", "ArrowDown"]);

/** Alt+Left and friends belong to the browser. */
function hasModifier(event: ReactKeyboardEvent): boolean {
  return event.altKey || event.ctrlKey || event.metaKey;
}

function sequenceNumber(index: number): string {
  return String(index + 1).padStart(2, "0");
}

function DesktopProjectRail({
  projects,
  activeProject,
  reducedMotion,
  onSelectProject,
}: SystemNavigatorProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const projectRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = projects.findIndex(({ slug }) => slug === activeProject.slug);

  useEffect(() => {
    const viewport = viewportRef.current;
    const activeNode = projectRefs.current[activeIndex];
    if (!viewport || !activeNode) return;
    const frame = requestAnimationFrame(() => {
      alignObservatoryRailNode(
        viewport,
        activeNode,
        "center",
        reducedMotion ? "auto" : "smooth",
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [activeIndex, reducedMotion]);

  const moveProjectFocus = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    // The rail is horizontal, so up and down keep scrolling the page.
    if (hasModifier(event) || VERTICAL_ARROWS.has(event.key)) return;
    const nextIndex = getNavigationTargetIndex(event.key, index, projects.length);
    if (nextIndex === null) return;
    event.preventDefault();
    onSelectProject(projects[nextIndex]);
    projectRefs.current[nextIndex]?.focus({ preventScroll: true });
  };

  return (
    <div className={styles.desktopNavigator} data-desktop-project-navigator>
      <div className={styles.desktopRailShell}>
        <div
          ref={viewportRef}
          className={styles.navigatorViewport}
          data-system-navigator-viewport
        >
          <div className={styles.navigatorTrack} role="tablist" aria-label="Projects">
            <span className={styles.navigatorConnector} aria-hidden="true" />
            {projects.map((project, index) => {
              const active = project.slug === activeProject.slug;
              return (
                <button
                  key={project.slug}
                  ref={(node) => {
                    projectRefs.current[index] = node;
                  }}
                  id={getObservatoryTabId(project.slug)}
                  type="button"
                  role="tab"
                  className={styles.navigatorNode}
                  aria-selected={active}
                  aria-controls={OBSERVATORY_PANEL_ID}
                  tabIndex={active ? 0 : -1}
                  data-observatory-project={project.slug}
                  data-active={active ? "true" : "false"}
                  onClick={() => onSelectProject(project)}
                  onKeyDown={(event) => moveProjectFocus(event, index)}
                >
                  <span className={styles.nodeIndex}>{sequenceNumber(index)}</span>
                  <span className={styles.nodeCopy}>
                    <span className={styles.nodeTitle}>{project.name}</span>
                    <span className={styles.nodeType}>{project.systemType}</span>
                  </span>
                  <span className={styles.nodeAction} aria-hidden="true">
                    SHOW PROJECT
                  </span>
                  <span className={styles.nodeProgress} aria-hidden="true">
                    <span />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function MobileSystemIndex({
  projects,
  activeProject,
  indexId,
  hidden,
  onSelectProject,
  onClose,
}: Omit<SystemNavigatorProps, "reducedMotion"> & {
  indexId: string;
  hidden: boolean;
  onClose: () => void;
}) {
  const projectRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectFromIndex = (project: ObservatoryProjectView) => {
    onSelectProject(project);
    onClose();
  };

  const moveIndexFocus = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (hasModifier(event)) return;
    const nextIndex = getNavigationTargetIndex(event.key, index, projects.length);
    if (nextIndex === null) return;
    event.preventDefault();
    onSelectProject(projects[nextIndex]);
    projectRefs.current[nextIndex]?.focus();
  };

  return (
    <div
      id={indexId}
      className={styles.mobileSystemIndex}
      data-mobile-system-index
      hidden={hidden}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      {projects.map((project, index) => {
        const active = project.slug === activeProject.slug;
        return (
          <button
            key={project.slug}
            ref={(node) => {
              projectRefs.current[index] = node;
            }}
            type="button"
            className={styles.mobileIndexItem}
            aria-current={active ? "true" : undefined}
            aria-label={`Select project ${sequenceNumber(index)}: ${project.name}`}
            data-mobile-project={project.slug}
            data-active={active ? "true" : "false"}
            onClick={() => selectFromIndex(project)}
            onKeyDown={(event) => moveIndexFocus(event, index)}
          >
            <span className={styles.mobileIndexNumber}>{sequenceNumber(index)}</span>
            <span className={styles.mobileIndexCopy}>
              <strong>{project.name}</strong>
              <span>{project.systemType}</span>
            </span>
            <span className={styles.mobileIndexState} aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}

function ProjectCommandBar({
  projects,
  activeProject,
  onSelectProject,
}: Omit<SystemNavigatorProps, "reducedMotion">) {
  const [indexOpen, setIndexOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const activeIndex = projects.findIndex(({ slug }) => slug === activeProject.slug);
  const previousIndex = (activeIndex - 1 + projects.length) % projects.length;
  const nextIndex = (activeIndex + 1) % projects.length;
  const indexId = "systems-project-index";

  const closeIndex = () => {
    setIndexOpen(false);
    requestAnimationFrame(() => toggleRef.current?.focus());
  };

  return (
    <div className={styles.mobileCommandNavigator} data-project-command-bar>
      <div className={styles.projectCommandBar}>
        <button
          type="button"
          className={styles.commandStep}
          aria-label={`Show previous project: ${projects[previousIndex].name}`}
          onClick={() => onSelectProject(projects[previousIndex])}
        >
          <span aria-hidden="true">&#8592;</span>
          <span>Previous</span>
        </button>
        <div className={styles.commandCurrent} data-command-current>
          <span>{formatObservatoryPosition(activeIndex, projects.length)}</span>
          <strong>{activeProject.name}</strong>
        </div>
        <button
          type="button"
          className={styles.commandStep}
          aria-label={`Show next project: ${projects[nextIndex].name}`}
          onClick={() => onSelectProject(projects[nextIndex])}
        >
          <span aria-hidden="true">&#8594;</span>
          <span>Next</span>
        </button>
      </div>
      <button
        ref={toggleRef}
        type="button"
        className={styles.indexToggle}
        aria-expanded={indexOpen}
        aria-controls={indexId}
        onClick={() => setIndexOpen((open) => !open)}
      >
        {indexOpen ? "CLOSE PROJECT LIST" : "VIEW PROJECT LIST"}
        <span aria-hidden="true">{indexOpen ? "−" : "+"}</span>
      </button>
      <MobileSystemIndex
        projects={projects}
        activeProject={activeProject}
        indexId={indexId}
        hidden={!indexOpen}
        onSelectProject={onSelectProject}
        onClose={closeIndex}
      />
    </div>
  );
}

export function SystemNavigator(props: SystemNavigatorProps) {
  const { projects, activeProject, onSelectProject } = props;
  const activeIndex = projects.findIndex(({ slug }) => slug === activeProject.slug);
  const previousIndex = (activeIndex - 1 + projects.length) % projects.length;
  const nextIndex = (activeIndex + 1) % projects.length;

  return (
    <nav
      className={styles.navigator}
      aria-label="Project navigation"
      data-system-navigator
      data-project-count={projects.length}
      data-observatory-entrance
    >
      <div className={styles.navigatorHeader}>
        <span className={styles.navigatorPosition}>
          {formatObservatoryPosition(activeIndex, projects.length)}
        </span>
        <div className={styles.navigatorActions}>
          <button
            type="button"
            className={styles.navigatorStep}
            aria-label={`Show previous project: ${projects[previousIndex].name}`}
            onClick={() => onSelectProject(projects[previousIndex])}
          >
            <span aria-hidden="true">&#8592;</span> PREVIOUS
          </button>
          <button
            type="button"
            className={styles.navigatorStep}
            aria-label={`Show next project: ${projects[nextIndex].name}`}
            onClick={() => onSelectProject(projects[nextIndex])}
          >
            NEXT <span aria-hidden="true">&#8594;</span>
          </button>
        </div>
      </div>
      <DesktopProjectRail {...props} />
      <ProjectCommandBar
        projects={projects}
        activeProject={activeProject}
        onSelectProject={onSelectProject}
      />
    </nav>
  );
}
