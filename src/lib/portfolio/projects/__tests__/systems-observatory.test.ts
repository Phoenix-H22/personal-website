import fs from "node:fs";
import path from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { buildObservatoryProjects } from "@/components/portfolio/systems-observatory/systems-observatory.config";
import { SystemsObservatorySection } from "@/components/portfolio/systems-observatory/systems-observatory-section";
import {
  hasMeaningfulViewportScroll,
  isInsideActiveAnnotation,
} from "@/components/portfolio/systems-observatory/systems-observatory-annotation-behavior";
import {
  getTechnologyInsight,
  SYSTEMS_OBSERVATORY_TECHNOLOGY_INSIGHTS,
} from "@/components/portfolio/systems-observatory/systems-observatory-insights";
import {
  formatObservatoryPosition,
  getNavigationTargetIndex,
  getObservatoryRailScrollTarget,
  getProjectTransitionDirection,
  resolveObservatoryGestureDirection,
  shouldStartObservatoryGesture,
} from "@/components/portfolio/systems-observatory/systems-observatory-navigation";
import { FEATURED_PROJECT_SLUGS } from "@/lib/portfolio/projects/canonical-projects";
import {
  getOrbitSystemBySlug,
  ORBIT_COUNTS,
} from "@/lib/portfolio/projects/orbit-systems";
import { MotionPreferenceProvider } from "@/lib/motion-preference-context";

const projects = buildObservatoryProjects();
const servedHtml = renderToStaticMarkup(
  createElement(MotionPreferenceProvider, null, createElement(SystemsObservatorySection)),
);

describe("Systems Observatory projects", () => {
  it("keeps the same seven projects in the same order", () => {
    expect(projects.map(({ slug }) => slug)).toEqual([
      "smart-lockers-platform",
      "warqah-store",
      "your-obour-guide",
      "autopay-eg",
      "nabd",
      "wasfaty-smart-vending",
      "alzahaby-loyalty-app",
    ]);
    expect(projects.map(({ slug }) => slug)).toEqual([...FEATURED_PROJECT_SLUGS]);
  });

  it.each(projects.map((project) => [project.slug, project] as const))(
    "takes the facts and the picture of %s from ORBIT_SYSTEMS",
    (slug, project) => {
      expect(getOrbitSystemBySlug(slug)).toMatchObject({
        name: project.name,
        summary: project.summary,
        myPart: project.myPart,
        status: project.status,
        ownership: project.ownership,
        results: project.results,
        tech: project.tech,
        cover: project.cover,
      });
      expect(project.statement ?? "").not.toContain("\u2014");
    },
  );

  it("offers the site, or the store pages when there is no site", () => {
    const linkKinds = Object.fromEntries(
      projects.map(({ slug, visitLinks }) => [slug, visitLinks.map(({ kind }) => kind)]),
    );
    expect(linkKinds).toEqual({
      "smart-lockers-platform": ["site"],
      "warqah-store": ["site"],
      "your-obour-guide": ["site"],
      "autopay-eg": ["site"],
      nabd: ["site"],
      "wasfaty-smart-vending": [],
      "alzahaby-loyalty-app": ["app-store", "google-play"],
    });
  });
});

describe("Systems Observatory served HTML", () => {
  it("shows the first project with its case study before any script runs", () => {
    const first = projects[0];
    expect(servedHtml).toMatch(/<h2[^>]*>\s*Projects\s*<\/h2>/);
    expect(servedHtml).toContain(first.summary);
    expect(servedHtml).toContain(first.myPart);
    expect(servedHtml.split(`href="/projects/${first.slug}"`)).toHaveLength(3);
    expect(servedHtml).toContain("Read the case study");
    expect(servedHtml).not.toMatch(/visibility:\s*hidden|opacity:\s*0/);
  });

  it("derives every count from the project list", () => {
    const text = servedHtml.replace(/<[^>]+>/g, "");
    expect(text).toContain(`${projects.length} of ${ORBIT_COUNTS.total} systems`);
    expect(text).toContain(
      `All projects / ${ORBIT_COUNTS.total} systems, ${ORBIT_COUNTS.live} live today`,
    );
    expect(text).not.toMatch(/production builds|cataloged/i);
  });

  it("renders one tab list with one tab stop and one labelled panel", () => {
    const tabs: string[] = servedHtml.match(/<button[^>]*role="tab"[^>]*>/g) ?? [];
    expect(tabs).toHaveLength(projects.length);
    expect(tabs.filter((tab) => tab.includes('tabindex="0"'))).toHaveLength(1);
    expect(tabs.filter((tab) => tab.includes('aria-selected="true"'))).toHaveLength(1);
    expect(servedHtml.match(/role="tablist"/g)).toHaveLength(1);

    const panels: string[] = servedHtml.match(/<div[^>]*role="tabpanel"[^>]*>/g) ?? [];
    expect(panels).toHaveLength(1);
    expect(panels[0]).not.toContain("tabindex");
    const panelId = panels[0].match(/ id="([^"]+)"/)?.[1];
    const labelId = panels[0].match(/aria-labelledby="([^"]+)"/)?.[1];
    expect(tabs.every((tab) => tab.includes(`aria-controls="${panelId}"`))).toBe(true);
    expect(tabs[0]).toContain(`id="${labelId}"`);
  });
});

describe("Systems Observatory navigation", () => {
  it("keeps every project reachable through circular keyboard navigation", () => {
    for (let index = 0; index < projects.length; index += 1) {
      expect(getNavigationTargetIndex("ArrowRight", index, projects.length)).toBe(
        (index + 1) % projects.length,
      );
      expect(getNavigationTargetIndex("ArrowDown", index, projects.length)).toBe(
        (index + 1) % projects.length,
      );
      expect(getNavigationTargetIndex("ArrowLeft", index, projects.length)).toBe(
        (index - 1 + projects.length) % projects.length,
      );
      expect(getNavigationTargetIndex("ArrowUp", index, projects.length)).toBe(
        (index - 1 + projects.length) % projects.length,
      );
      expect(getNavigationTargetIndex("Home", index, projects.length)).toBe(0);
      expect(getNavigationTargetIndex("End", index, projects.length)).toBe(
        projects.length - 1,
      );
    }
  });

  it("formats active project positions without off-by-one errors", () => {
    expect(formatObservatoryPosition(0, 7)).toBe("01 / 07");
    expect(formatObservatoryPosition(3, 7)).toBe("04 / 07");
    expect(formatObservatoryPosition(6, 7)).toBe("07 / 07");
  });

  it("aligns first, middle, and final project tabs to their local boundaries", () => {
    const geometry = { viewportSize: 300, contentSize: 900, nodeSize: 240 };
    expect(
      getObservatoryRailScrollTarget({ ...geometry, nodeStart: 0 }, "start"),
    ).toBe(0);
    expect(
      getObservatoryRailScrollTarget({ ...geometry, nodeStart: 330 }, "center"),
    ).toBe(300);
    expect(
      getObservatoryRailScrollTarget({ ...geometry, nodeStart: 660 }, "end"),
    ).toBe(600);
  });

  it("clamps project-tab alignment to actual rail bounds", () => {
    const geometry = { viewportSize: 300, contentSize: 900, nodeSize: 240 };
    expect(
      getObservatoryRailScrollTarget({ ...geometry, nodeStart: -80 }, "start"),
    ).toBe(0);
    expect(
      getObservatoryRailScrollTarget({ ...geometry, nodeStart: 820 }, "end"),
    ).toBe(600);
  });

  it.each([
    [{ deltaX: -60, deltaY: 8, durationMs: 260 }, 1],
    [{ deltaX: 60, deltaY: 8, durationMs: 260 }, -1],
    [{ deltaX: -35, deltaY: 4, durationMs: 60 }, 1],
    [{ deltaX: 78, deltaY: 96, durationMs: 200 }, null],
    [{ deltaX: 40, deltaY: 4, durationMs: 240 }, null],
  ] as const)("resolves completed gesture %j as %s", (sample, direction) => {
    expect(resolveObservatoryGestureDirection(sample)).toBe(direction);
  });

  it("rejects mouse dragging from interactive descendants", () => {
    expect(
      shouldStartObservatoryGesture({ primary: true, button: 0, interactive: true }),
    ).toBe(false);
    expect(
      shouldStartObservatoryGesture({ primary: true, button: 0, interactive: false }),
    ).toBe(true);
  });

  it("uses the shortest logical transition across project wraparound", () => {
    expect(getProjectTransitionDirection(6, 0, 7)).toBe(1);
    expect(getProjectTransitionDirection(0, 6, 7)).toBe(-1);
    expect(getProjectTransitionDirection(1, 4, 7)).toBe(1);
    expect(getProjectTransitionDirection(5, 2, 7)).toBe(-1);
  });
});

describe("Systems Observatory annotations", () => {
  it("keeps only the exact active trigger and panel inside the annotation boundary", () => {
    const trigger = new EventTarget();
    const panel = new EventTarget();
    const narrative = new EventTarget();
    expect(isInsideActiveAnnotation([narrative, trigger], trigger, panel)).toBe(true);
    expect(isInsideActiveAnnotation([narrative, panel], trigger, panel)).toBe(true);
    expect(isInsideActiveAnnotation([narrative], trigger, panel)).toBe(false);
  });

  it("ignores tiny scroll shifts and closes after meaningful viewport movement", () => {
    const openedAt = { x: 0, y: 120 };
    expect(hasMeaningfulViewportScroll(openedAt, { x: 2, y: 124 })).toBe(false);
    expect(hasMeaningfulViewportScroll(openedAt, { x: 0, y: 128 })).toBe(true);
  });

  it("keeps technology insight configuration presentation-only", () => {
    const allowedFields = ["category", "sentence"];
    for (const [projectSlug, insights] of Object.entries(
      SYSTEMS_OBSERVATORY_TECHNOLOGY_INSIGHTS,
    )) {
      const project = projects.find(({ slug }) => slug === projectSlug);
      expect(project).toBeDefined();
      for (const [technology, insight] of Object.entries(insights ?? {})) {
        expect(project?.tech).toContain(technology);
        expect(Object.keys(insight).sort()).toEqual(
          Object.keys(insight).filter((field) => allowedFields.includes(field)).sort(),
        );
        expect(insight.sentence.trim()).not.toBe("");
      }
    }
  });

  it("renders insights only for configured project and technology pairs", () => {
    expect(getTechnologyInsight("smart-lockers-platform", "Laravel 11")?.sentence).toMatch(
      /command lifecycles/,
    );
    expect(getTechnologyInsight("smart-lockers-platform", "Unknown runtime")).toBeNull();
    expect(getTechnologyInsight("unknown-project", "Laravel 11")).toBeNull();
  });
});

describe("Systems Observatory integration boundaries", () => {
  const root = process.cwd();
  const readSource = (file: string) => fs.readFileSync(path.join(root, file), "utf8");

  it("mounts only through the typed V2 exhibition flag", () => {
    const variants = readSource("src/lib/portfolio/portfolio-variant.ts");
    const page = readSource("src/components/portfolio/portfolio-page.tsx");
    expect(variants).toMatch(/current:[\s\S]*showSystemsExhibition:\s*false/);
    expect(variants).toMatch(/v2:[\s\S]*showSelectedSystems:\s*false/);
    expect(variants).toMatch(/v2:[\s\S]*showSystemsExhibition:\s*true/);
    expect(page).toMatch(/config\.sections\.showSystemsExhibition/);
    expect(page).toMatch(/SystemsObservatorySection/);
  });

  it("keeps route, media, and client-data scope closed", () => {
    const experience = readSource(
      "src/components/portfolio/systems-observatory/systems-observatory-experience.tsx",
    );
    const presentation = readSource(
      "src/components/portfolio/systems-observatory/systems-observatory-presentation.tsx",
    );
    const projectNavigation = readSource(
      "src/components/portfolio/systems-observatory/systems-observatory-project-navigation.tsx",
    );
    const clientSource = `${experience}\n${presentation}\n${projectNavigation}`;
    expect(fs.existsSync(path.join(root, "src", "app", "projects"))).toBe(true);
    expect(clientSource).not.toMatch(/architectureDiagram|gallery/i);
    expect(clientSource).not.toMatch(/public-projects\.(?:snapshot|editorial)\.json/);
    expect(clientSource).not.toMatch(/orbit-systems/);
    expect(experience).toMatch(/effective === "reduced"/);
    expect(projectNavigation).toMatch(/aria-label=.*project/i);
    expect(presentation.match(/<LazyMedia\b/g)).toHaveLength(1);
  });

  it("uses exact capture-phase annotation boundaries without broad owner markers", () => {
    const annotations = readSource(
      "src/components/portfolio/systems-observatory/systems-observatory-annotations.tsx",
    );
    const presentation = readSource(
      "src/components/portfolio/systems-observatory/systems-observatory-presentation.tsx",
    );
    expect(annotations).toContain("event.composedPath()");
    expect(annotations).toMatch(
      /addEventListener\("pointerdown", closeFromOutside, true\)/,
    );
    expect(annotations).not.toContain("closest(");
    expect(annotations).not.toContain("data-annotation-owner");
    expect(presentation).not.toContain("data-annotation-owner");
  });

  it("renders the System Navigator before stage narrative and removes the old rail", () => {
    const presentation = readSource(
      "src/components/portfolio/systems-observatory/systems-observatory-presentation.tsx",
    );
    const panelComposition = presentation.slice(
      presentation.indexOf("export function ObservatoryPanel"),
    );
    expect(panelComposition.indexOf("<SystemNavigator")).toBeGreaterThan(-1);
    expect(panelComposition.indexOf("<SystemNavigator")).toBeLessThan(
      panelComposition.indexOf("<ActiveProjectStage"),
    );
    expect(panelComposition.match(/<SystemNavigator\b/g)).toHaveLength(1);
    expect(presentation).not.toContain("Lens sequence");
  });

  it("swaps the desktop rail for the command bar on small screens", () => {
    const stylesheet = readSource(
      "src/styles/portfolio/systems-observatory.module.scss",
    );
    expect(stylesheet).toMatch(/\.desktopNavigator\s*\{[\s\S]*display:\s*none/);
    expect(stylesheet).toMatch(/\.mobileCommandNavigator\s*\{[\s\S]*display:\s*block/);
  });

  it("provides an accessible mobile command bar and complete inline index", () => {
    const projectNavigation = readSource(
      "src/components/portfolio/systems-observatory/systems-observatory-project-navigation.tsx",
    );
    expect(projectNavigation).toContain("data-project-command-bar");
    expect(projectNavigation).toContain("data-mobile-system-index");
    expect(projectNavigation).toMatch(/aria-expanded=\{indexOpen\}/);
    expect(projectNavigation).toMatch(/aria-controls=\{indexId\}/);
    expect(projectNavigation).toMatch(/event\.key === "Escape"/);
    expect(projectNavigation).toMatch(/projects\.map/);
    expect(projectNavigation).toMatch(/onSelectProject\(project\)/);
  });

  it("prevents arbitrary character breaking in evidence values", () => {
    const stylesheet = readSource(
      "src/styles/portfolio/systems-observatory.module.scss",
    );
    const evidenceValueBlocks = [
      ...stylesheet.matchAll(/\.evidenceValue\s*\{([^}]*)\}/g),
    ].map(([, declarations]) => declarations);
    expect(evidenceValueBlocks.some((block) => /word-break:\s*normal/.test(block))).toBe(
      true,
    );
    expect(evidenceValueBlocks.every((block) => !/overflow-wrap:\s*anywhere/.test(block))).toBe(
      true,
    );
  });

  it("keeps motion on whatever the operating system asks for", () => {
    const stylesheet = readSource(
      "src/styles/portfolio/systems-observatory.module.scss",
    );
    expect(stylesheet).not.toContain("prefers-reduced-motion");
  });
});
