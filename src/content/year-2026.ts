import { CONTRIBUTION_DAYS } from "@/content/year-2026-days";
import type { CanonicalProjectSlug } from "@/lib/portfolio/projects/canonical-projects";

/**
 * Every fact on /2026 lives here. The 3D city and the written list both read
 * these, so a number can never differ between the two.
 */

export const TABLES = { before: 893, after: 156 } as const;
export const TABLES_DROPPED = TABLES.before - TABLES.after;

/** From the owner's GitHub profile, private work included. */
export const CONTRIBUTIONS = CONTRIBUTION_DAYS.reduce((sum, count) => sum + count, 0);
export const REPOSITORIES = 167;

export const EVALS = {
  howTo: { passed: 35, total: 35 },
  whyBefore: { passed: 2, total: 15 },
  whyAfter: { passed: 14, total: 15 },
} as const;

/** Four places that send messages and three that send comments. */
export const CHANNELS = [
  "WhatsApp",
  "Instagram",
  "Facebook",
  "Telegram",
  "Facebook comments",
  "Instagram comments",
  "TikTok comments",
] as const;

export interface YearApp {
  slug: CanonicalProjectSlug;
  name: string;
  screen: string;
}

export const APPS: readonly YearApp[] = [
  { slug: "atlas-med", name: "Atlas Med", screen: "/2026/atlas-med.webp" },
  { slug: "cashly", name: "Cashly", screen: "/2026/cashly.webp" },
  { slug: "your-obour-guide", name: "Your Obour Guide", screen: "/2026/your-obour-guide.webp" },
  { slug: "alzahaby-loyalty-app", name: "Alzahaby", screen: "/2026/alzahaby-loyalty-app.webp" },
];

export const STORE_APPS = ["Shopify", "WooCommerce", "Salla"] as const;
export const SAAS_PRODUCTS = ["Nabd", "Autopay"] as const;
export const CLIENT_PLATFORMS = ["Dive With Us", "DreamCrowd"] as const;
export const SECURITY_PACKAGE = "Mobile security";
export const MACHINES = ["Smart lockers", "Flower and chocolate vending", "Medicine vending"] as const;
export const AGENTS_IN_PRODUCTION = ["ERP agent", "WhatsApp sales agent"] as const;

export const STACK = [
  "Laravel",
  "Python",
  "FastAPI",
  "Flutter",
  "Node.js",
  "NestJS",
  "React",
  "Next.js",
  "Vue",
  "Capacitor",
  "TypeScript",
  "MySQL",
  "PostgreSQL",
  "Redis",
  "Docker",
  "MQTT",
] as const;

export const PAYMENT_GATEWAYS = [
  "Stripe",
  "PayPal",
  "Paymob",
  "PayTabs",
  "Tap",
  "Moyasar",
  "bKash",
  "QiCard",
  "DirectPay",
] as const;

/** Products of the year that have a page of their own on this site. */
const PAGES: Readonly<Record<string, CanonicalProjectSlug>> = {
  ...Object.fromEntries(APPS.map(({ name, slug }) => [name, slug])),
  "Smart lockers": "smart-lockers-platform",
  "Flower and chocolate vending": "chocolate-smart-vending",
  "Medicine vending": "wasfaty-smart-vending",
  Nabd: "nabd",
  Autopay: "autopay-eg",
};

export interface YearItem {
  name: string;
  slug?: CanonicalProjectSlug;
}

const linked = (names: readonly string[]): YearItem[] => names.map((name) => ({ name, slug: PAGES[name] }));

/** Shorter names for the links beside the machines themselves. */
export const MACHINE_LINKS: readonly YearItem[] = [
  { name: "Lockers", slug: PAGES["Smart lockers"] },
  { name: "Flowers & chocolate", slug: PAGES["Flower and chocolate vending"] },
  { name: "Medicine", slug: PAGES["Medicine vending"] },
];
export const SAAS_LINKS = linked(SAAS_PRODUCTS);

/** The whole year as plain text, for a visitor who skips the tour. */
export const YEAR_LIST: readonly { title: string; items: readonly YearItem[] }[] = [
  { title: "Mobile apps", items: linked(APPS.map(({ name }) => name)) },
  { title: "AI agents in production", items: linked(AGENTS_IN_PRODUCTION) },
  { title: "Channels in one CRM inbox", items: linked(CHANNELS) },
  { title: "Connected machines", items: linked(MACHINES) },
  { title: "Store apps and plugins", items: linked(STORE_APPS) },
  { title: "SaaS products", items: SAAS_LINKS },
  { title: "Client platforms", items: linked(CLIENT_PLATFORMS) },
  { title: "CRM rebuild", items: linked([`${TABLES.before} tables down to ${TABLES.after}`, "Laravel 8 to 13"]) },
  { title: "Security", items: linked([`${SECURITY_PACKAGE} package for Atlas Med`]) },
  {
    title: "GitHub",
    items: linked([`${CONTRIBUTIONS.toLocaleString("en")} contributions in ${REPOSITORIES} repositories`]),
  },
  { title: "Built with", items: linked(STACK) },
  { title: "Payment gateways", items: linked(PAYMENT_GATEWAYS) },
];
