import type { CanonicalProjectSlug } from "@/lib/portfolio/projects/canonical-projects";

/**
 * Public-facing project roles. They say what he did, never Founder,
 * Architect, Owner, Lead, Senior, Principal, or CTO as a title.
 */
export const PUBLIC_PROJECT_ROLE_BY_SLUG = {
  "warqah-store": "Backend & DevOps Engineer",
  "smart-lockers-platform": "Backend Software Engineer",
  "autopay-eg": "Software Engineer",
  "your-obour-guide": "Software Engineer",
  cashly: "Software Engineer",
  nabd: "Software Engineer",
  "atlas-med": "Software Engineer",
  "alzahaby-loyalty-app": "Flutter Software Engineer",
  "chocolate-smart-vending": "Backend Software Engineer",
  "smart-analyst": "Backend Software Engineer",
  "wasfaty-smart-vending": "Backend Software Engineer",
  "riders-shopify-wordpress": "Software Engineer",
  "sim-express": "Backend Software Engineer",
  tawfir: "Software Engineer, backend and web",
  "pdf-extractor": "Software Engineer",
  pinoyaid: "Software Engineer",
} as const satisfies Record<CanonicalProjectSlug, string>;

export type PublicProjectRole =
  (typeof PUBLIC_PROJECT_ROLE_BY_SLUG)[CanonicalProjectSlug];

export function publicProjectRole(slug: CanonicalProjectSlug): PublicProjectRole {
  return PUBLIC_PROJECT_ROLE_BY_SLUG[slug];
}

const FORBIDDEN_ROLE_PATTERN =
  /\b(founder|architect|owner|principal|cto|senior|lead)\b/i;

export function isForbiddenPublicRole(role: string): boolean {
  return FORBIDDEN_ROLE_PATTERN.test(role);
}
