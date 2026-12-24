import type { CanonicalProjectSlug } from "@/lib/portfolio/projects/canonical-projects";

export type TechnologyInsightCategory =
  | "backend"
  | "database"
  | "messaging"
  | "device"
  | "interface"
  | "infrastructure";

export interface TechnologyInsight {
  sentence: string;
  category?: TechnologyInsightCategory;
}

export const SYSTEMS_OBSERVATORY_TECHNOLOGY_INSIGHTS: Partial<
  Record<CanonicalProjectSlug, Readonly<Record<string, TechnologyInsight>>>
> = {
  "smart-lockers-platform": {
    "Laravel 11": {
      sentence:
        "Runs the API: tenant rules, command lifecycles and the state of every locker door.",
      category: "backend",
    },
    MQTT: {
      sentence: "Carries door commands to the lockers and their status back.",
      category: "messaging",
    },
    Python: {
      sentence: "The agent on the Raspberry Pi that opens the doors.",
      category: "device",
    },
  },
  "warqah-store": {
    "Laravel 12": {
      sentence: "Keeps orders, stock, payments and shipping in step.",
      category: "backend",
    },
    Sanctum: {
      sentence: "Handles sign-in to the store's API.",
      category: "infrastructure",
    },
    Redis: {
      sentence: "Runs the queues that keep busy sales days moving.",
      category: "database",
    },
  },
  "your-obour-guide": {
    "Laravel 10": {
      sentence: "One API and admin panel behind the app and the website.",
      category: "backend",
    },
    Flutter: {
      sentence: "The app on the App Store, Google Play and AppGallery.",
      category: "interface",
    },
    "Next.js": {
      sentence: "The public website.",
      category: "interface",
    },
  },
  "autopay-eg": {
    "Laravel 13": {
      sentence: "Matches each transfer to its invoice, once, then tells the merchant's store.",
      category: "backend",
    },
    "Vue 3": {
      sentence: "The web app where merchants see invoices and payments.",
      category: "interface",
    },
    Inertia: {
      sentence: "Connects the Vue screens to Laravel without a separate API.",
      category: "interface",
    },
  },
  nabd: {
    "Laravel 12": {
      sentence: "Turns store events into messages and keeps each merchant's data apart.",
      category: "backend",
    },
    "Node.js": {
      sentence: "Runs the WhatsApp service, separate from the main platform.",
      category: "messaging",
    },
    Express: {
      sentence: "The web layer of the WhatsApp service.",
      category: "messaging",
    },
  },
  cashly: {
    "Next.js": {
      sentence: "The web app, in Arabic and English.",
      category: "interface",
    },
    "Laravel 12": {
      sentence: "Reads each entry, checks for duplicates and keeps the ledger.",
      category: "backend",
    },
    MySQL: {
      sentence: "Keeps every movement with at least two sides that add up to zero.",
      category: "database",
    },
  },
  "alzahaby-loyalty-app": {
    Flutter: {
      sentence: "One codebase for the App Store and Google Play apps.",
      category: "interface",
    },
    mobile_scanner: {
      sentence: "Reads product codes, links and plain labels with the phone camera.",
      category: "device",
    },
  },
};

export function getTechnologyInsight(
  projectSlug: string,
  technology: string,
): TechnologyInsight | null {
  const projectInsights = SYSTEMS_OBSERVATORY_TECHNOLOGY_INSIGHTS[
    projectSlug as CanonicalProjectSlug
  ];
  return projectInsights?.[technology] ?? null;
}
