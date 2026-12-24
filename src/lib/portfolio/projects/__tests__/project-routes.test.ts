import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CANONICAL_PROJECT_SLUGS } from "@/lib/portfolio/projects/canonical-projects";
import {
  allProjectPaths,
  forgetListOrigin,
  isProjectsPathname,
  PROJECT_FILTERS,
  projectFilterFromSearch,
  projectFilterPath,
  PROJECTS_INDEX_PATH,
  projectSlugFromPathname,
  resolveProjectsView,
  syncProjectsFilter,
  syncProjectsLocation,
} from "@/lib/portfolio/projects/project-routes";

describe("public project share URLs", () => {
  it("maps every canonical project to /projects/[slug], never a hash fragment", () => {
    expect(PROJECTS_INDEX_PATH).toBe("/projects");
    expect(allProjectPaths()).toHaveLength(16);
    expect(allProjectPaths()).toEqual(
      CANONICAL_PROJECT_SLUGS.map((slug) => `/projects/${slug}`),
    );
    expect(allProjectPaths().some((path) => path.includes("#"))).toBe(false);
  });

  it("reads a canonical slug out of a project pathname and ignores everything else", () => {
    expect(projectSlugFromPathname("/projects/nabd")).toBe("nabd");
    expect(projectSlugFromPathname("/projects/warqah-store/")).toBe("warqah-store");
    expect(projectSlugFromPathname("/projects")).toBeNull();
    expect(projectSlugFromPathname("/projects/not-a-project")).toBeNull();
    expect(projectSlugFromPathname("/v2/work/nabd")).toBeNull();
  });

  it("knows when the visitor has left the project pages", () => {
    expect(isProjectsPathname("/projects")).toBe(true);
    expect(isProjectsPathname("/projects/nabd")).toBe(true);
    expect(isProjectsPathname("/")).toBe(false);
    expect(isProjectsPathname("/projects-archive")).toBe(false);
  });
});

describe("page or dialog", () => {
  it("opens a case study as a dialog only when it was pushed from the list", () => {
    expect(resolveProjectsView("/projects/nabd", { caseStudyFrom: "list" })).toEqual({
      slug: "nabd",
      mode: "dialog",
    });
    for (const state of [null, undefined, {}, "list", { caseStudyFrom: "other" }]) {
      expect(resolveProjectsView("/projects/nabd", state)).toEqual({
        slug: "nabd",
        mode: "page",
      });
    }
  });

  it("shows the list when the address has no project", () => {
    expect(resolveProjectsView("/projects", { caseStudyFrom: "list" }).slug).toBeNull();
  });
});

describe("filter in the address", () => {
  it("round-trips every filter", () => {
    for (const filter of PROJECT_FILTERS) {
      const { search } = new URL(projectFilterPath(filter), "https://alkady.dev");
      expect(projectFilterFromSearch(search)).toBe(filter);
    }
    expect(projectFilterPath("all")).toBe("/projects");
  });

  it("shows everything for an unknown or missing value", () => {
    expect(projectFilterFromSearch("?show=archived")).toBe("all");
    expect(projectFilterFromSearch("?show=")).toBe("all");
    expect(projectFilterFromSearch("")).toBe("all");
  });
});

describe("history entries", () => {
  interface Entry {
    state: unknown;
    path: string;
  }
  const NEXT_STATE = { __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: "tree" };
  let entries: Entry[];

  function current(): Entry {
    return entries[entries.length - 1];
  }

  beforeEach(() => {
    entries = [{ state: NEXT_STATE, path: "/projects?show=live" }];
    vi.stubGlobal("window", {
      get location() {
        return new URL(current().path, "https://alkady.dev");
      },
      history: {
        get state() {
          return current().state;
        },
        pushState(state: unknown, _title: string, path: string) {
          entries.push({ state, path });
        },
        replaceState(state: unknown, _title: string, path: string) {
          const { pathname, search } = new URL(path, "https://alkady.dev");
          entries[entries.length - 1] = { state, path: pathname + search };
        },
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("opens from the list with one step, so Back returns to the filtered list", () => {
    syncProjectsLocation("/projects/nabd", "push", true);
    // Previous and Next inside the dialog replace that step.
    syncProjectsLocation("/projects/cashly", "replace", true);

    expect(entries.map(({ path }) => path)).toEqual([
      "/projects?show=live",
      "/projects/cashly",
    ]);
    expect(current().state).toMatchObject({ ...NEXT_STATE, caseStudyFrom: "list" });
  });

  it("does not carry the dialog mark from one page to the next", () => {
    entries = [{ state: { ...NEXT_STATE, caseStudyFrom: "list" }, path: "/projects/nabd" }];
    syncProjectsLocation("/projects/cashly");
    expect(resolveProjectsView("/projects/cashly", current().state).mode).toBe("page");
  });

  it("turns a reloaded dialog into a page and keeps the rest of the state", () => {
    entries = [{ state: { ...NEXT_STATE, caseStudyFrom: "list" }, path: "/projects/nabd" }];
    forgetListOrigin();
    expect(entries).toHaveLength(1);
    expect(current().path).toBe("/projects/nabd");
    expect(current().state).toMatchObject(NEXT_STATE);
    expect(resolveProjectsView("/projects/nabd", current().state).mode).toBe("page");
  });

  it("filters without adding a Back step", () => {
    syncProjectsFilter("completed");
    syncProjectsFilter("all");
    expect(entries.map(({ path }) => path)).toEqual(["/projects"]);
  });
});
