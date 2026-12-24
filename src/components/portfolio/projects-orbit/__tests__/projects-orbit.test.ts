import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OrbitMechanicDiagram } from "@/components/portfolio/projects-orbit/orbit-mechanic-diagram";
import { ProjectsOrbit } from "@/components/portfolio/projects-orbit/projects-orbit";
import {
  domainChips,
  filterSystems,
  nextInList,
  ownerChips,
} from "@/components/portfolio/projects-orbit/use-projects-orbit";
import { resolveDossier } from "@/lib/portfolio/projects/orbit-dossiers";
import { ORBIT_SYSTEMS } from "@/lib/portfolio/projects/orbit-systems";

const route = vi.hoisted(() => ({ pathname: "/projects" }));
vi.mock("next/navigation", () => ({ usePathname: () => route.pathname }));

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#x27;");
}

function serve(pathname: string): string {
  route.pathname = pathname;
  return renderToStaticMarkup(createElement(ProjectsOrbit));
}

beforeEach(() => {
  route.pathname = "/projects";
});

describe("the served /projects page", () => {
  it("names the page and serves the figures as real numbers", () => {
    const html = serve("/projects");

    expect(html).toMatch(/<h1[^>]*>Projects<\/h1>/);
    expect(html).toMatch(/Warqah Store sales<\/dt><dd[^>]*>EGP 21M\+<\/dd>/);
    expect(html).toMatch(/NABD messages a week<\/dt><dd[^>]*>5,000\+<\/dd>/);
  });

  it("links every tile to its case study, with its sentence and ownership", () => {
    const html = serve("/projects");

    for (const { slug, summary, ownership } of ORBIT_SYSTEMS) {
      const tile = html.match(new RegExp(`<a id="project-${slug}".*?</a>`, "s"))?.[0];
      expect(tile, slug).toContain(`href="/projects/${slug}"`);
      expect(tile, slug).toContain(escapeHtml(summary));
      expect(tile, slug).toContain(ownership);
    }
  });

  it("keeps the navigation out of main", () => {
    const html = serve("/projects");

    expect(html.indexOf("data-portfolio-navigation")).toBeLessThan(
      html.indexOf('<main id="main-content"'),
    );
  });
});

describe("a served case study", () => {
  it.each(ORBIT_SYSTEMS)("$slug holds its full text and one h1", (system) => {
    const html = serve(`/projects/${system.slug}`);
    const { facts, problem, built, mechanisms, architecture } = resolveDossier(system);

    const texts = [
      system.name,
      problem,
      built,
      facts.stack.join(", "),
      ...mechanisms.flatMap(({ title, front, how }) => [title, front, how]),
      ...architecture.map(({ label }) => label),
    ];
    for (const text of texts) expect(html).toContain(escapeHtml(text));
    for (const { href } of system.links) expect(html).toContain(escapeHtml(href));
    expect(html.match(/<h1/g)).toHaveLength(1);
  });

  it.each(ORBIT_SYSTEMS)("$slug has a diagram for every mechanism", (system) => {
    for (const { code } of resolveDossier(system).mechanisms) {
      const diagram = renderToStaticMarkup(
        createElement(OrbitMechanicDiagram, { slug: system.slug, code }),
      );
      expect(diagram, code).toContain("<animate");
    }
  });
});

describe("filters", () => {
  it("counts what each chip would show with the other filter kept", () => {
    for (const { value, count } of domainChips("all", "own")) {
      expect(count, value).toBe(filterSystems(value, "own").length);
    }
    for (const { value, count } of ownerChips("IoT & Connected Hardware", "all")) {
      expect(count, value).toBe(filterSystems("IoT & Connected Hardware", value).length);
    }
  });

  it("moves to the next project of the filtered wall and wraps around", () => {
    const own = filterSystems("all", "own");

    expect(nextInList(own[0].slug, own)).toBe(own[1]);
    expect(nextInList(own[own.length - 1].slug, own)).toBe(own[0]);
  });

  it("uses the whole list for a project outside the filtered wall", () => {
    const own = filterSystems("all", "own");
    const outside = ORBIT_SYSTEMS.findIndex((system) => !own.includes(system));

    expect(nextInList(ORBIT_SYSTEMS[outside].slug, own)).toBe(
      ORBIT_SYSTEMS[(outside + 1) % ORBIT_SYSTEMS.length],
    );
  });
});
