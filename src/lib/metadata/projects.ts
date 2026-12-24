import type { Metadata } from "next";

import {
  PROJECTS_INDEX_DESCRIPTION,
  PROJECTS_INDEX_TITLE,
  projectImageAlt,
  projectPageDescription,
  projectPageTitle,
} from "@/lib/metadata/page-copy";
import { personNode } from "@/lib/metadata/person";
import { getSiteUrl } from "@/lib/metadata/site";
import {
  projectSocialImagePath,
  projectsIndexSocialImagePath,
  socialJpeg,
} from "@/lib/metadata/social-image";
import {
  ORBIT_SYSTEMS,
  getOrbitSystemBySlug,
  type OrbitSystem,
} from "@/lib/portfolio/projects/orbit-systems";
import {
  PROJECTS_INDEX_PATH,
  projectPath,
} from "@/lib/portfolio/projects/project-routes";
import { RECRUITER_PROFILE } from "@/lib/portfolio/recruiter-profile";
import type { ProjectLink } from "@/types/portfolio-ui";

const INDEXABLE_ROBOTS = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    "max-image-preview": "large" as const,
    "max-snippet": -1,
    "max-video-preview": -1,
  },
};

const STORE_PLATFORMS: Partial<Record<ProjectLink["kind"], string>> = {
  "app-store": "iOS",
  "google-play": "Android",
  appgallery: "Android",
};

function requireSystem(slug: string): OrbitSystem {
  const system = getOrbitSystemBySlug(slug);
  if (!system) throw new Error(`Unknown project: ${slug}`);
  return system;
}

export function getProjectsIndexMetadata(): Metadata {
  const image = socialJpeg(projectsIndexSocialImagePath(), PROJECTS_INDEX_TITLE);

  return {
    // Absolute: the title already names him, so the layout template must not.
    title: { absolute: PROJECTS_INDEX_TITLE },
    description: PROJECTS_INDEX_DESCRIPTION,
    authors: [{ name: RECRUITER_PROFILE.name, url: "/" }],
    alternates: { canonical: PROJECTS_INDEX_PATH },
    robots: INDEXABLE_ROBOTS,
    openGraph: {
      type: "website",
      locale: "en_US",
      title: PROJECTS_INDEX_TITLE,
      description: PROJECTS_INDEX_DESCRIPTION,
      url: PROJECTS_INDEX_PATH,
      siteName: RECRUITER_PROFILE.name,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: PROJECTS_INDEX_TITLE,
      description: PROJECTS_INDEX_DESCRIPTION,
      images: [image],
    },
  };
}

export function buildProjectPageMetadata({ slug }: { slug: string }): Metadata {
  const system = requireSystem(slug);
  const title = projectPageTitle(system);
  const description = projectPageDescription(system);
  const canonical = projectPath(slug);
  const image = socialJpeg(projectSocialImagePath(slug), projectImageAlt(system));

  return {
    title: { absolute: title },
    description,
    authors: [{ name: RECRUITER_PROFILE.name, url: "/" }],
    creator: RECRUITER_PROFILE.name,
    alternates: { canonical },
    robots: INDEXABLE_ROBOTS,
    openGraph: {
      type: "article",
      locale: "en_US",
      title,
      description,
      url: canonical,
      siteName: RECRUITER_PROFILE.name,
      images: [image],
      authors: [RECRUITER_PROFILE.name],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

function breadcrumbNode(siteUrl: URL, trail: readonly (readonly [name: string, path: string])[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: trail.map(([name, path], index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: new URL(path, siteUrl).toString(),
    })),
  };
}

export function getProjectsIndexJsonLd(siteUrl: URL = getSiteUrl()) {
  const collectionUrl = new URL(PROJECTS_INDEX_PATH, siteUrl).toString();
  const person = personNode(siteUrl);

  return {
    "@context": "https://schema.org",
    "@graph": [
      person,
      {
        "@type": "CollectionPage",
        "@id": collectionUrl,
        name: PROJECTS_INDEX_TITLE,
        description: PROJECTS_INDEX_DESCRIPTION,
        url: collectionUrl,
        inLanguage: "en-US",
        isPartOf: { "@type": "WebSite", name: RECRUITER_PROFILE.name, url: siteUrl.toString() },
        author: { "@id": person["@id"] },
        mainEntity: { "@id": `${collectionUrl}#list` },
      },
      {
        "@type": "ItemList",
        "@id": `${collectionUrl}#list`,
        name: "Projects",
        numberOfItems: ORBIT_SYSTEMS.length,
        itemListOrder: "https://schema.org/ItemListOrderAscending",
        itemListElement: ORBIT_SYSTEMS.map((system, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: system.name,
          url: new URL(projectPath(system.slug), siteUrl).toString(),
        })),
      },
      breadcrumbNode(siteUrl, [
        ["Home", "/"],
        ["Projects", PROJECTS_INDEX_PATH],
      ]),
    ],
  };
}

/**
 * The published app a case study is about, or `null` when the project has no
 * store listing. Ratings, prices and user counts are left out on purpose:
 * there is no public source for them.
 */
function mobileAppNode(system: OrbitSystem, caseStudyUrl: string) {
  const listings = system.links.filter(({ kind }) => kind in STORE_PLATFORMS);
  if (!listings.length) return null;

  const site = system.links.find(({ kind }) => kind === "site");
  const platforms = new Set(listings.map(({ kind }) => STORE_PLATFORMS[kind]));

  return {
    "@type": "MobileApplication",
    "@id": `${caseStudyUrl}#app`,
    name: system.name,
    description: system.summary,
    operatingSystem: [...platforms].join(", "),
    installUrl: listings.map(({ href }) => href),
    ...(site ? { url: site.href } : {}),
  };
}

export function getProjectJsonLd(
  { slug }: { slug: string },
  siteUrl: URL = getSiteUrl(),
) {
  const system = requireSystem(slug);
  const url = new URL(projectPath(slug), siteUrl).toString();
  const person = personNode(siteUrl);
  const app = mobileAppNode(system, url);

  return {
    "@context": "https://schema.org",
    "@graph": [
      person,
      {
        "@type": "CreativeWork",
        "@id": url,
        name: system.name,
        description: projectPageDescription(system),
        url,
        image: new URL(projectSocialImagePath(slug), siteUrl).toString(),
        inLanguage: "en-US",
        author: { "@id": person["@id"] },
        ...(app ? { about: { "@id": app["@id"] } } : {}),
        isPartOf: {
          "@type": "CollectionPage",
          "@id": new URL(PROJECTS_INDEX_PATH, siteUrl).toString(),
          name: PROJECTS_INDEX_TITLE,
        },
      },
      ...(app ? [app] : []),
      breadcrumbNode(siteUrl, [
        ["Home", "/"],
        ["Projects", PROJECTS_INDEX_PATH],
        [system.name, projectPath(slug)],
      ]),
    ],
  };
}
