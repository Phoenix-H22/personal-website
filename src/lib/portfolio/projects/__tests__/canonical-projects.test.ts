import { describe, expect, it } from "vitest";

import {
  CANONICAL_PROJECT_SLUGS,
  CANONICAL_PROJECT_TITLES,
  FEATURED_PROJECT_SLUGS,
  LISTING_PROJECT_SLUGS,
  validateCanonicalProjectSelection,
} from "@/lib/portfolio/projects/canonical-projects";

const validSelection = CANONICAL_PROJECT_TITLES.map((title) => ({
  title,
  needsImages: false,
  needsMyAnswer: false,
}));

describe("canonical portfolio projects", () => {
  it("defines 16 unique titles and slugs", () => {
    expect(CANONICAL_PROJECT_TITLES).toHaveLength(16);
    expect(CANONICAL_PROJECT_SLUGS).toHaveLength(16);
    expect(new Set(CANONICAL_PROJECT_TITLES).size).toBe(16);
    expect(new Set(CANONICAL_PROJECT_SLUGS).size).toBe(16);
    expect(CANONICAL_PROJECT_TITLES.some((title) => /backup/i.test(title))).toBe(false);
  });

  it("locks the approved featured and listing order", () => {
    expect(FEATURED_PROJECT_SLUGS).toEqual([
      "smart-lockers-platform",
      "warqah-store",
      "your-obour-guide",
      "autopay-eg",
      "nabd",
      "cashly",
      "alzahaby-loyalty-app",
    ]);
    expect(LISTING_PROJECT_SLUGS).toEqual([
      "warqah-store",
      "smart-lockers-platform",
      "autopay-eg",
      "your-obour-guide",
      "cashly",
      "nabd",
      "atlas-med",
      "alzahaby-loyalty-app",
      "chocolate-smart-vending",
      "smart-analyst",
      "wasfaty-smart-vending",
      "riders-shopify-wordpress",
      "sim-express",
      "tawfir",
      "pdf-extractor",
      "pinoyaid",
    ]);
  });

  it("accepts only complete, ready canonical selections", () => {
    expect(validateCanonicalProjectSelection(validSelection)).toEqual(validSelection);
  });

  it.each([
    ["missing project", validSelection.slice(1)],
    ["duplicate title", [...validSelection.slice(0, -1), validSelection[0]]],
    [
      "backup title",
      [
        ...validSelection.slice(0, -1),
        { ...validSelection[0], title: "Wasfaty Smart Vending - Backup" },
      ],
    ],
    [
      "images required",
      validSelection.map((record, index) =>
        index === 0 ? { ...record, needsImages: true } : record,
      ),
    ],
    [
      "owner answer required",
      validSelection.map((record, index) =>
        index === 0 ? { ...record, needsMyAnswer: true } : record,
      ),
    ],
  ])("rejects %s", (_label, records) => {
    expect(() => validateCanonicalProjectSelection(records)).toThrow();
  });
});
