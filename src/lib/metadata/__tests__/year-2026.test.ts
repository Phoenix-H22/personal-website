import { expect, it } from "vitest";

import sitemap from "@/app/sitemap";
import { getSocialPreviewHtml } from "@/lib/metadata/social-preview";
import { getYear2026Metadata } from "@/lib/metadata/year-2026";

const DESCRIPTION =
  "Fly through my year as a 3D city: 4 mobile apps, 2 AI agents, 3 connected machines and a CRM database cut from 893 tables to 156.";

it("describes /2026 the same way in search, in shared links and to link unfurlers", () => {
  const metadata = getYear2026Metadata();
  const preview = getSocialPreviewHtml("/2026", new URL("https://alkady.dev"));

  expect(metadata.description).toBe(DESCRIPTION);
  expect(metadata.openGraph).toMatchObject({
    url: "/2026",
    description: DESCRIPTION,
    images: [{ url: "/2026/share.jpg", width: 1200, height: 630 }],
  });
  expect(preview).toContain(DESCRIPTION);
  expect(preview).toContain("https://alkady.dev/2026/share.jpg");
});

it("lists /2026 in the sitemap", () => {
  expect(sitemap().some(({ url }) => url.endsWith("/2026"))).toBe(true);
});
