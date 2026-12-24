import type { Metadata } from "next";

import { HOME_DESCRIPTION, HOME_TITLE } from "@/lib/metadata/page-copy";
import { homeSocialImagePath, socialJpeg } from "@/lib/metadata/social-image";
import { RECRUITER_PROFILE } from "@/lib/portfolio/recruiter-profile";

export const HOME_PATH = "/";

const HOME_IMAGE = socialJpeg(homeSocialImagePath(), HOME_TITLE);

export function getHomePageMetadata(): Metadata {
  return {
    title: {
      absolute: HOME_TITLE,
    },
    description: HOME_DESCRIPTION,
    alternates: {
      canonical: HOME_PATH,
    },
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      type: "website",
      locale: "en_US",
      title: HOME_TITLE,
      description: HOME_DESCRIPTION,
      url: HOME_PATH,
      siteName: RECRUITER_PROFILE.name,
      images: [HOME_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: HOME_TITLE,
      description: HOME_DESCRIPTION,
      images: [HOME_IMAGE],
    },
  };
}
