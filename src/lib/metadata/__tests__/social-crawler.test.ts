import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { projectImageAlt, projectPageTitle } from "@/lib/metadata/page-copy";
import { renderSocialCardHtml } from "@/lib/metadata/social-card-html";
import { isSocialCrawler } from "@/lib/metadata/social-crawler";
import {
  homeSocialImagePath,
  projectSocialImagePath,
  projectsIndexSocialImagePath,
} from "@/lib/metadata/social-image";
import { getSocialPreviewHtml } from "@/lib/metadata/social-preview";
import { ORBIT_SYSTEMS } from "@/lib/portfolio/projects/orbit-systems";

const SITE = new URL("https://alkady.dev");

/** WhatsApp stops reading early, so the whole card stays tiny. */
const MAX_CARD_LENGTH = 2500;

describe("social crawler cards", () => {
  it("treats link unfurlers as social crawlers and leaves search engines on the real page", () => {
    expect(isSocialCrawler("WhatsApp/2.23.20.0")).toBe(true);
    expect(isSocialCrawler("facebookexternalhit/1.1")).toBe(true);
    expect(isSocialCrawler("Twitterbot/1.0")).toBe(true);
    expect(isSocialCrawler("LinkedInBot/1.0")).toBe(true);
    expect(isSocialCrawler("Mozilla/5.0 Chrome/120.0")).toBe(false);
    expect(isSocialCrawler("Mozilla/5.0 (compatible; Googlebot/2.1)")).toBe(false);
    expect(isSocialCrawler("facebookexternalua/1.1")).toBe(true);
  });

  it("serves the home page card", () => {
    const home = getSocialPreviewHtml("/", SITE);

    expect(home).toContain('og:url" content="https://alkady.dev/"');
    expect(home).toContain('og:title" content="Abdalrhman M. Alkady, Software Engineer"');
    expect(home).toContain('og:image" content="https://alkady.dev/share-home.jpg"');
    expect(home).toContain("16 systems built, 9 live today.");
    expect(home?.length).toBeLessThan(MAX_CARD_LENGTH);
  });

  it("escapes text and puts the Open Graph tags near the top", () => {
    const html = renderSocialCardHtml({
      title: 'Lockers & "doors"',
      description: "A <b>store</b>.",
      url: "https://alkady.dev/projects/warqah-store",
      image: "https://alkady.dev/portfolio/projects/warqah-store/share.jpg",
      imageAlt: "Warqah Store",
      type: "article",
    });

    expect(html).toContain('og:title" content="Lockers &amp; &quot;doors&quot;"');
    expect(html).toContain('og:description" content="A &lt;b&gt;store&lt;/b&gt;."');
    expect(html.indexOf("og:title")).toBeLessThan(500);
  });

  it("serves the project list card, with or without a trailing slash", () => {
    const listing = getSocialPreviewHtml("/projects", SITE);

    expect(listing).toContain('og:title" content="Projects by Abdalrhman M. Alkady"');
    expect(listing).toContain("/portfolio/projects/share-index.jpg");
    expect(listing?.length).toBeLessThan(MAX_CARD_LENGTH);
    expect(getSocialPreviewHtml("/projects/", SITE)).toBe(listing);
  });

  it.each(ORBIT_SYSTEMS.map((system) => [system.slug, system] as const))(
    "serves a card for /projects/%s",
    (slug, system) => {
      const html = getSocialPreviewHtml(`/projects/${slug}`, SITE);

      expect(html).toContain(`og:url" content="https://alkady.dev/projects/${slug}"`);
      expect(html).toContain(`https://alkady.dev/portfolio/projects/${slug}/share.jpg`);
      expect(html).toContain(projectPageTitle(system));
      expect(html).toContain(projectImageAlt(system));
      expect(html?.length).toBeLessThan(MAX_CARD_LENGTH);
    },
  );

  it("has no card for a page that does not exist or has moved", () => {
    expect(getSocialPreviewHtml("/projects/not-a-project", SITE)).toBeNull();
    expect(getSocialPreviewHtml("/v2", SITE)).toBeNull();
  });

  it("points only at share images that are published", () => {
    const missing = [
      homeSocialImagePath(),
      projectsIndexSocialImagePath(),
      ...ORBIT_SYSTEMS.map(({ slug }) => projectSocialImagePath(slug)),
    ].filter((image) => !fs.existsSync(path.join(process.cwd(), "public", image)));

    expect(missing).toEqual([]);
  });
});
