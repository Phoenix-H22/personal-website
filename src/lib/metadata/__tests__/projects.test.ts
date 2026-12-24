import { describe, expect, it } from "vitest";

import { getHomePageMetadata } from "@/lib/metadata/home";
import { getPersonJsonLd } from "@/lib/metadata/person";
import {
  buildProjectPageMetadata,
  getProjectJsonLd,
  getProjectsIndexJsonLd,
  getProjectsIndexMetadata,
} from "@/lib/metadata/projects";
import {
  OG_IMAGE_TYPE,
  projectSocialImagePath,
  projectsIndexSocialImagePath,
} from "@/lib/metadata/social-image";
import { CANONICAL_PROJECT_SLUGS } from "@/lib/portfolio/projects/canonical-projects";
import { projectPath } from "@/lib/portfolio/projects/project-routes";

const SITE = new URL("https://alkady.dev");
const APP_SLUGS = ["your-obour-guide", "cashly", "atlas-med", "alzahaby-loyalty-app"];

function graphNode(slug: string, type: string) {
  return getProjectJsonLd({ slug }, SITE)["@graph"].find(
    (node) => node["@type"] === type,
  );
}

describe("page metadata", () => {
  it("describes the home page the same way in search and in shared links", () => {
    const metadata = getHomePageMetadata();
    const description =
      "Software engineer in Egypt. I build backends, APIs and integrations, and the web and mobile apps that use them. 16 systems built, 9 live today.";

    expect(metadata.title).toEqual({ absolute: "Abdalrhman M. Alkady, Software Engineer" });
    expect(metadata.description).toBe(description);
    expect(metadata.openGraph?.description).toBe(description);
    expect(metadata.twitter?.description).toBe(description);
    expect(metadata.alternates?.canonical).toBe("/");
  });

  it("indexes the project list at /projects", () => {
    const metadata = getProjectsIndexMetadata();

    expect(metadata.title).toEqual({ absolute: "Projects by Abdalrhman M. Alkady" });
    expect(metadata.description).toBe(
      "16 systems built, 9 live today: online stores, payments, messaging, smart lockers and mobile apps. Each has a case study.",
    );
    expect(metadata.alternates?.canonical).toBe("/projects");
    expect(metadata.robots).toMatchObject({ index: true, follow: true });
    expect(metadata.openGraph).toMatchObject({
      type: "website",
      url: "/projects",
      images: [
        { url: projectsIndexSocialImagePath(), type: OG_IMAGE_TYPE, width: 1200, height: 630 },
      ],
    });
  });

  it("gives a case study its name, summary and his part", () => {
    const metadata = buildProjectPageMetadata({ slug: "alzahaby-loyalty-app" });

    expect(metadata.title).toEqual({
      absolute: "Alzahaby Loyalty App, case study by Abdalrhman M. Alkady",
    });
    expect(metadata.description).toBe(
      "A loyalty app for cable customers: scan a code, collect points, redeem gifts. I built the app. The client's backend decides the points.",
    );
  });

  it.each(CANONICAL_PROJECT_SLUGS)("makes /projects/%s an indexable page of its own", (slug) => {
    const metadata = buildProjectPageMetadata({ slug });

    expect(metadata.alternates?.canonical).toBe(projectPath(slug));
    expect(metadata.robots).toMatchObject({ index: true, follow: true });
    expect(metadata.description).not.toContain("undefined");
    expect(metadata.openGraph).toMatchObject({
      type: "article",
      url: projectPath(slug),
      description: metadata.description,
      images: [
        { url: projectSocialImagePath(slug), type: OG_IMAGE_TYPE, width: 1200, height: 630 },
      ],
    });
  });

  it("does not repeat a title or a description between projects", () => {
    const pages = CANONICAL_PROJECT_SLUGS.map((slug) => buildProjectPageMetadata({ slug }));

    expect(new Set(pages.map(({ title }) => JSON.stringify(title))).size).toBe(pages.length);
    expect(new Set(pages.map(({ description }) => description)).size).toBe(pages.length);
  });

  it("refuses an unknown project", () => {
    expect(() => buildProjectPageMetadata({ slug: "not-a-project" })).toThrow(/not-a-project/);
  });
});

describe("structured data", () => {
  it("lists every project by its own URL", () => {
    const list = getProjectsIndexJsonLd(SITE)["@graph"].find(
      (node) => node["@type"] === "ItemList",
    ) as { numberOfItems: number; itemListElement: { url: string }[] };

    expect(list.numberOfItems).toBe(CANONICAL_PROJECT_SLUGS.length);
    expect(list.itemListElement.map(({ url }) => url).sort()).toEqual(
      CANONICAL_PROJECT_SLUGS.map((slug) => `https://alkady.dev/projects/${slug}`).sort(),
    );
  });

  it("describes a project as a creative work by him", () => {
    expect(graphNode("nabd", "CreativeWork")).toMatchObject({
      name: "NABD",
      url: "https://alkady.dev/projects/nabd",
      image: "https://alkady.dev/portfolio/projects/nabd/share.jpg",
      author: { "@id": getPersonJsonLd(SITE)["@id"] },
    });
  });

  it("adds a mobile app only for projects with a store listing", () => {
    const withApp = CANONICAL_PROJECT_SLUGS.filter((slug) =>
      graphNode(slug, "MobileApplication"),
    );
    expect([...withApp].sort()).toEqual([...APP_SLUGS].sort());

    expect(graphNode("cashly", "MobileApplication")).toMatchObject({
      name: "Cashly",
      url: "https://cashly.life/",
      operatingSystem: "iOS, Android",
      installUrl: [
        "https://apps.apple.com/app/id6821726627",
        "https://play.google.com/store/apps/details?id=life.cashly.app",
      ],
    });
  });

  it("claims no rating, price or user count", () => {
    for (const slug of CANONICAL_PROJECT_SLUGS) {
      expect(JSON.stringify(getProjectJsonLd({ slug }, SITE))).not.toMatch(
        /"(aggregateRating|review|offers|interactionStatistic)"/,
      );
    }
  });
});
