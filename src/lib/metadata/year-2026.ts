import type { Metadata } from "next";

import { YEAR_2026_DESCRIPTION, YEAR_2026_TITLE } from "@/lib/metadata/page-copy";
import { socialJpeg, year2026SocialImagePath } from "@/lib/metadata/social-image";
import { RECRUITER_PROFILE } from "@/lib/portfolio/recruiter-profile";

export const YEAR_2026_PATH = "/2026";

const IMAGE = socialJpeg(year2026SocialImagePath(), YEAR_2026_TITLE);

export function getYear2026Metadata(): Metadata {
  return {
    title: { absolute: YEAR_2026_TITLE },
    description: YEAR_2026_DESCRIPTION,
    alternates: { canonical: YEAR_2026_PATH },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      locale: "en_US",
      title: YEAR_2026_TITLE,
      description: YEAR_2026_DESCRIPTION,
      url: YEAR_2026_PATH,
      siteName: RECRUITER_PROFILE.name,
      images: [IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: YEAR_2026_TITLE,
      description: YEAR_2026_DESCRIPTION,
      images: [IMAGE],
    },
  };
}
