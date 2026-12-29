import { HOME_PATH } from "@/lib/metadata/home";
import {
  HOME_DESCRIPTION,
  HOME_TITLE,
  PROJECTS_INDEX_DESCRIPTION,
  PROJECTS_INDEX_TITLE,
  YEAR_2026_DESCRIPTION,
  YEAR_2026_TITLE,
  projectImageAlt,
  projectPageDescription,
  projectPageTitle,
} from "@/lib/metadata/page-copy";
import { renderSocialCardHtml } from "@/lib/metadata/social-card-html";
import {
  homeSocialImagePath,
  projectSocialImagePath,
  projectsIndexSocialImagePath,
  year2026SocialImagePath,
} from "@/lib/metadata/social-image";
import { YEAR_2026_PATH } from "@/lib/metadata/year-2026";
import { ORBIT_SYSTEMS } from "@/lib/portfolio/projects/orbit-systems";
import {
  PROJECTS_INDEX_PATH,
  projectPath,
} from "@/lib/portfolio/projects/project-routes";

const catalogs = new Map<string, ReadonlyMap<string, string>>();

function normalizePath(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

export function buildSocialPreviewCatalog(
  siteUrl: URL,
): ReadonlyMap<string, string> {
  const absolute = (path: string) => new URL(path, siteUrl).toString();

  return new Map<string, string>([
    [
      HOME_PATH,
      renderSocialCardHtml({
        title: HOME_TITLE,
        description: HOME_DESCRIPTION,
        url: absolute(HOME_PATH),
        image: absolute(homeSocialImagePath()),
        imageAlt: HOME_TITLE,
        type: "website",
      }),
    ],
    [
      PROJECTS_INDEX_PATH,
      renderSocialCardHtml({
        title: PROJECTS_INDEX_TITLE,
        description: PROJECTS_INDEX_DESCRIPTION,
        url: absolute(PROJECTS_INDEX_PATH),
        image: absolute(projectsIndexSocialImagePath()),
        imageAlt: PROJECTS_INDEX_TITLE,
        type: "website",
      }),
    ],
    [
      YEAR_2026_PATH,
      renderSocialCardHtml({
        title: YEAR_2026_TITLE,
        description: YEAR_2026_DESCRIPTION,
        url: absolute(YEAR_2026_PATH),
        image: absolute(year2026SocialImagePath()),
        imageAlt: YEAR_2026_TITLE,
        type: "website",
      }),
    ],
    ...ORBIT_SYSTEMS.map((system): [string, string] => [
      projectPath(system.slug),
      renderSocialCardHtml({
        title: projectPageTitle(system),
        description: projectPageDescription(system),
        url: absolute(projectPath(system.slug)),
        image: absolute(projectSocialImagePath(system.slug)),
        imageAlt: projectImageAlt(system),
        type: "article",
      }),
    ]),
  ]);
}

export function getSocialPreviewHtml(
  pathname: string,
  siteUrl: URL,
): string | null {
  const origin = siteUrl.origin;
  let catalog = catalogs.get(origin);
  if (!catalog) {
    catalog = buildSocialPreviewCatalog(siteUrl);
    catalogs.set(origin, catalog);
  }
  return catalog.get(normalizePath(pathname)) ?? null;
}
