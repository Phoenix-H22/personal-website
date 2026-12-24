import { describe, expect, it } from "vitest";

import { FEATURED_PROJECT_SLUGS, LISTING_PROJECT_SLUGS } from "@/lib/portfolio/projects/canonical-projects";
import mediaManifest from "@/lib/portfolio/projects/data/public-media-manifest.json";
import projectSnapshot from "@/lib/portfolio/projects/data/public-projects.snapshot.json";
import { PortfolioProjectRepository } from "@/lib/portfolio/projects/repository";

describe("PortfolioProjectRepository", () => {
  const repository = new PortfolioProjectRepository(projectSnapshot, mediaManifest);

  it("returns the approved featured order", () => {
    expect(repository.getFeaturedProjects().map(({ slug }) => slug)).toEqual(
      FEATURED_PROJECT_SLUGS,
    );
  });

  it("returns every project in listing order", () => {
    const projects = repository.getWorkIndexProjects();
    expect(projects.map(({ slug }) => slug)).toEqual(LISTING_PROJECT_SLUGS);
    expect(new Set(projects.map(({ listingOrder }) => listingOrder)).size).toBe(
      LISTING_PROJECT_SLUGS.length,
    );
  });

  it("returns null for unknown slugs", () => {
    expect(repository.getProjectBySlug("backup-project")).toBeNull();
  });

  it("excludes planned case studies from published slugs", () => {
    expect(repository.getPublishedCaseStudySlugs()).toEqual([]);
  });

  it("joins the published pictures and offers no retired architecture poster", () => {
    expect(repository.getProjectBySlug("smart-lockers-platform")?.cover.sha256).toHaveLength(64);
    for (const project of repository.getWorkIndexProjects()) {
      expect(project.architectureDiagram).toBeNull();
    }
  });
});
