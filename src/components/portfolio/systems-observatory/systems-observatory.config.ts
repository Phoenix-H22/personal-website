import { FEATURED_PROJECT_SLUGS } from "@/lib/portfolio/projects/canonical-projects";
import {
  getOrbitSystemBySlug,
  type OrbitSystem,
} from "@/lib/portfolio/projects/orbit-systems";
import type { ProjectLink } from "@/types/portfolio-ui";

/**
 * Server-side view model of the home "Projects" viewer. Facts come from
 * ORBIT_SYSTEMS; this file adds only the accent colour and his own words.
 * Client components import types from here, never values, so the full project
 * list stays out of the browser bundle.
 */

export type ObservatoryAccent = "cyan" | "blue" | "violet" | "amber" | "green";

type ObservatoryProjectSlug = (typeof FEATURED_PROJECT_SLUGS)[number];

interface ObservatoryProjectFrame {
  accent: ObservatoryAccent;
  /** First person, and only where it is true of the whole sentence. */
  statement?: string;
}

export interface ObservatoryProjectView
  extends Pick<
    OrbitSystem,
    | "slug"
    | "name"
    | "systemType"
    | "summary"
    | "myPart"
    | "ownership"
    | "status"
    | "statusNote"
    | "results"
    | "tech"
    | "cover"
  > {
  accent: ObservatoryAccent;
  statement: string | null;
  /** The product site, or its store pages when it has no site. */
  visitLinks: readonly ProjectLink[];
}

const PROJECT_FRAMES: Record<ObservatoryProjectSlug, ObservatoryProjectFrame> = {
  "smart-lockers-platform": {
    accent: "cyan",
    statement:
      "I was asked to build one integration. I designed the platform every future integration could use.",
  },
  "warqah-store": {
    accent: "amber",
    statement:
      "When orders, inventory, payments, and shipping all move at once, reliability becomes the product.",
  },
  "your-obour-guide": {
    accent: "violet",
    statement:
      "I built the Laravel API, Flutter app, public website, and the path to ship them together.",
  },
  "autopay-eg": {
    accent: "blue",
    statement:
      "I built Autopay from the first invoice flow through to production, every product layer.",
  },
  nabd: { accent: "green" },
  "wasfaty-smart-vending": { accent: "cyan" },
  "alzahaby-loyalty-app": { accent: "blue" },
};

function getVisitLinks(links: readonly ProjectLink[]): readonly ProjectLink[] {
  const site = links.find(({ kind }) => kind === "site");
  if (site) return [site];
  return links.filter(({ kind }) => kind === "app-store" || kind === "google-play");
}

export function buildObservatoryProjects(): ObservatoryProjectView[] {
  return FEATURED_PROJECT_SLUGS.map((slug) => {
    const system = getOrbitSystemBySlug(slug);
    if (!system) throw new Error(`Missing featured project: ${slug}`);
    const { accent, statement = null } = PROJECT_FRAMES[slug];
    return {
      slug: system.slug,
      name: system.name,
      systemType: system.systemType,
      summary: system.summary,
      myPart: system.myPart,
      ownership: system.ownership,
      status: system.status,
      statusNote: system.statusNote,
      results: system.results,
      tech: system.tech,
      cover: system.cover,
      accent,
      statement,
      visitLinks: getVisitLinks(system.links),
    };
  });
}
