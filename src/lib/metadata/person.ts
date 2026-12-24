import { getSiteUrl } from "@/lib/metadata/site";
import { RECRUITER_PROFILE } from "@/lib/portfolio/recruiter-profile";

/** The Person entry on its own, for use inside a larger `@graph`. */
export function personNode(siteUrl: URL) {
  return {
    "@type": "Person",
    "@id": new URL("/#person", siteUrl).toString(),
    name: RECRUITER_PROFILE.name,
    url: new URL("/", siteUrl).toString(),
    email: `mailto:${RECRUITER_PROFILE.email}`,
    jobTitle: "Software Engineer",
    sameAs: [
      RECRUITER_PROFILE.linkedin,
      RECRUITER_PROFILE.github,
      RECRUITER_PROFILE.upwork,
    ],
    knowsAbout: [
      "Backend development",
      "APIs and integrations",
      "Payments",
      "Connected hardware",
      "Mobile apps",
    ],
  };
}

/** Structured data for the home page. */
export function getPersonJsonLd(siteUrl: URL = getSiteUrl()) {
  return { "@context": "https://schema.org", ...personNode(siteUrl) };
}
