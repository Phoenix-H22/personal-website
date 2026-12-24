import {
  CANONICAL_PROJECT_SLUGS,
  isCanonicalProjectSlug,
  type CanonicalProjectSlug,
} from "@/lib/portfolio/projects/canonical-projects";
import type { CaseStudyMode } from "@/types/portfolio-ui";

export const PROJECTS_INDEX_PATH = "/projects";

export type ProjectsLocationPath =
  | typeof PROJECTS_INDEX_PATH
  | `/projects/${string}`;

/** Values of `?show=` on the list. "all" is the bare `/projects` address. */
export const PROJECT_FILTERS = ["all", "live", "own", "completed"] as const;
export type ProjectFilter = (typeof PROJECT_FILTERS)[number];

/** What `/projects` and `/projects/<slug>` are showing. No slug is the list. */
export interface ProjectsView {
  slug: CanonicalProjectSlug | null;
  mode: CaseStudyMode;
}

export function projectPath(slug: string): `/projects/${string}` {
  return `/projects/${slug}`;
}

export function allProjectPaths(): readonly `/projects/${string}`[] {
  return CANONICAL_PROJECT_SLUGS.map((slug) => projectPath(slug));
}

export function projectSlugFromPathname(
  pathname: string,
): CanonicalProjectSlug | null {
  const match = /^\/projects\/([^/]+)\/?$/.exec(pathname);
  if (!match) return null;
  return isCanonicalProjectSlug(match[1]) ? match[1] : null;
}

/** False once the visitor has left for another page, for example with Back. */
export function isProjectsPathname(pathname: string): boolean {
  return /^\/projects(\/|$)/.test(pathname);
}

/**
 * History entries pushed from the list carry `caseStudyFrom: "list"`. Those
 * open as a dialog over it. Any other address of a case study is a page.
 */
export function resolveProjectsView(
  pathname: string,
  historyState: unknown,
): ProjectsView {
  const slug = projectSlugFromPathname(pathname);
  return { slug, mode: slug && cameFromList(historyState) ? "dialog" : "page" };
}

export function projectFilterFromSearch(search: string): ProjectFilter {
  const value = new URLSearchParams(search).get("show");
  return PROJECT_FILTERS.find((filter) => filter === value) ?? "all";
}

export function projectFilterPath(filter: ProjectFilter): string {
  return filter === "all"
    ? PROJECTS_INDEX_PATH
    : `${PROJECTS_INDEX_PATH}?show=${filter}`;
}

function cameFromList(historyState: unknown): boolean {
  return (
    typeof historyState === "object" &&
    historyState !== null &&
    "caseStudyFrom" in historyState &&
    historyState.caseStudyFrom === "list"
  );
}

function projectsHistoryState(fromList: boolean): object {
  // Next skips ACTION_RESTORE when `__NA` is set. Restore was falling through
  // to a document load when the URL changed between listing and a slug.
  return {
    ...window.history.state,
    __NA: true,
    caseStudyFrom: fromList ? "list" : undefined,
  };
}

/**
 * Update the projects URL without asking Next to fetch a new RSC tree.
 * `router.push('/projects/[slug]')` was falling through to a document load.
 */
export function syncProjectsLocation(
  path: ProjectsLocationPath,
  mode: "push" | "replace" = "push",
  fromList = false,
): void {
  if (window.location.pathname === path) return;
  const data = projectsHistoryState(fromList);
  if (mode === "replace") {
    window.history.replaceState(data, "", path);
    return;
  }
  window.history.pushState(data, "", path);
}

/** Write the filter to the address. Filtering never adds a Back step. */
export function syncProjectsFilter(filter: ProjectFilter): void {
  window.history.replaceState(
    projectsHistoryState(false),
    "",
    projectFilterPath(filter),
  );
}

/**
 * A reload keeps `history.state`, but the list is no longer mounted behind the
 * case study, so this entry is a page from now on.
 */
export function forgetListOrigin(): void {
  if (!cameFromList(window.history.state)) return;
  window.history.replaceState(
    projectsHistoryState(false),
    "",
    window.location.href,
  );
}
