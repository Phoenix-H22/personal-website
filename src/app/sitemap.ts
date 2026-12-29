import type { MetadataRoute } from "next";

import { getSiteUrl } from "@/lib/metadata/site";
import { YEAR_2026_PATH } from "@/lib/metadata/year-2026";
import { CANONICAL_PROJECT_SLUGS } from "@/lib/portfolio/projects/canonical-projects";
import {
  PROJECTS_INDEX_PATH,
  projectPath,
} from "@/lib/portfolio/projects/project-routes";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const routes = [
    { path: "/", priority: 1 },
    { path: PROJECTS_INDEX_PATH, priority: 0.9 },
    { path: YEAR_2026_PATH, priority: 0.8 },
    ...CANONICAL_PROJECT_SLUGS.map((slug) => ({
      path: projectPath(slug),
      priority: 0.8,
    })),
  ] as const;

  return routes.map(({ path, priority }) => ({
    url: new URL(path, siteUrl).toString(),
    changeFrequency: "monthly" as const,
    priority,
  }));
}
