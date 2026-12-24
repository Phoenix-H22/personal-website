/**
 * The 15 projects in the order the site lists them. Titles and slugs run in
 * parallel; every other list of projects is checked against these two.
 */
export const CANONICAL_PROJECT_TITLES = [
  "Warqah Store",
  "Smart Lockers Platform",
  "Autopay EG",
  "Your Obour Guide",
  "Cashly",
  "NABD",
  "Atlas Med",
  "Alzahaby Loyalty App",
  "Chocolate Smart Vending",
  "Wasfaty Smart Vending",
  "Riders Integrations",
  "SIM Express",
  "Tawfir",
  "PDF Extractor",
  "PinoyAid",
] as const;

export const CANONICAL_PROJECT_SLUGS = [
  "warqah-store",
  "smart-lockers-platform",
  "autopay-eg",
  "your-obour-guide",
  "cashly",
  "nabd",
  "atlas-med",
  "alzahaby-loyalty-app",
  "chocolate-smart-vending",
  "wasfaty-smart-vending",
  "riders-shopify-wordpress",
  "sim-express",
  "tawfir",
  "pdf-extractor",
  "pinoyaid",
] as const;

export const CANONICAL_PROJECTS = CANONICAL_PROJECT_TITLES.map(
  (title, index) => ({ title, slug: CANONICAL_PROJECT_SLUGS[index] }),
);

/** Read only by the retired home explorer. The home page uses `LIVE_SYSTEMS`. */
export const FEATURED_PROJECT_SLUGS = [
  "smart-lockers-platform",
  "warqah-store",
  "your-obour-guide",
  "autopay-eg",
  "nabd",
  "wasfaty-smart-vending",
  "alzahaby-loyalty-app",
] as const;

/** Work-index order is the canonical order. */
export const LISTING_PROJECT_SLUGS = CANONICAL_PROJECT_SLUGS;

export type CanonicalProjectTitle = (typeof CANONICAL_PROJECT_TITLES)[number];
export type CanonicalProjectSlug = (typeof CANONICAL_PROJECT_SLUGS)[number];

export function isCanonicalProjectSlug(
  value: string,
): value is CanonicalProjectSlug {
  return (CANONICAL_PROJECT_SLUGS as readonly string[]).includes(value);
}

export interface CanonicalProjectSelectionRecord {
  title: string;
  needsImages: boolean;
  needsMyAnswer: boolean;
}

export function validateCanonicalProjectSelection(
  records: CanonicalProjectSelectionRecord[],
): CanonicalProjectSelectionRecord[] {
  if (records.length !== CANONICAL_PROJECT_TITLES.length) {
    throw new Error(`Expected ${CANONICAL_PROJECT_TITLES.length} canonical projects`);
  }
  const seen = new Set<string>();
  for (const record of records) {
    if (!(CANONICAL_PROJECT_TITLES as readonly string[]).includes(record.title)) {
      throw new Error(`Unknown canonical project title: ${record.title}`);
    }
    if (seen.has(record.title)) {
      throw new Error(`Duplicate canonical project title: ${record.title}`);
    }
    if (record.needsImages) {
      throw new Error(`${record.title} still requires approved images`);
    }
    if (record.needsMyAnswer) {
      throw new Error(`${record.title} still requires an owner decision`);
    }
    seen.add(record.title);
  }
  const missing = CANONICAL_PROJECT_TITLES.filter((title) => !seen.has(title));
  if (missing.length) throw new Error(`Missing canonical projects: ${missing.join(", ")}`);
  return records;
}
