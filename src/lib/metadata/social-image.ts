/**
 * Share cards. The older `opengraph.jpg` files stay online for links that were
 * already shared; they are cached for a year, so new artwork needs new names.
 */
export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const;
export const OG_IMAGE_TYPE = "image/jpeg";

/** Cards drawn again after they were published. */
const REDRAWN: Readonly<Record<string, string>> = { "alzahaby-loyalty-app": "share-2.jpg" };

export function projectSocialImagePath(slug: string): string {
  return `/portfolio/projects/${slug}/${REDRAWN[slug] ?? "share.jpg"}`;
}

export function projectsIndexSocialImagePath(): string {
  return "/portfolio/projects/share-index.jpg";
}

export function homeSocialImagePath(): string {
  return "/share-home.jpg";
}

export function year2026SocialImagePath(): string {
  return "/2026/share.jpg";
}

export function socialJpeg(url: string, alt: string) {
  return {
    url,
    width: OG_IMAGE_SIZE.width,
    height: OG_IMAGE_SIZE.height,
    type: OG_IMAGE_TYPE,
    alt,
  };
}
