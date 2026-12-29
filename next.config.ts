import type { NextConfig } from "next";

/** Never change one of these files in place: browsers keep it for a year. */
const SHARE_IMAGES = [
  "/share-home.jpg",
  "/2026/:path+",
  "/portfolio/projects/share-index.jpg",
  "/portfolio/projects/:slug/share.jpg",
  "/portfolio/projects/:slug/share-2.jpg",
  // Former names, still used by links that were shared before the redesign.
  "/opengraph.jpg",
  "/portfolio/projects/opengraph.jpg",
  "/portfolio/projects/:slug/opengraph.jpg",
];

/** Internal visual QA pages: open while developing, not on the live site. */
const INTERNAL_PAGE_REDIRECTS =
  process.env.NODE_ENV === "production"
    ? [{ source: "/design-system/:path*", destination: "/", permanent: false }]
    : [];

/** The uncut video states project counts and a description that are now wrong. */
const RETIRED_VIDEO_REDIRECT = {
  source: "/promo/promo4k.mp4",
  destination: "/promo/promo-1080.mp4",
  permanent: false,
};

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Dev only: allow loading /_next/* over 127.0.0.1 as well as localhost, so
  // opening the app on either host doesn't 403 the client chunks (which breaks
  // hydration and stops the JS-driven animations).
  allowedDevOrigins: ["localhost", "127.0.0.1"],
  images: {
    // 31 days. A changed picture needs a new file name.
    minimumCacheTTL: 2678400,
    // Screenshots hold small text, which the default quality of 75 blurs.
    qualities: [90],
  },
  async headers() {
    return [
      ...SHARE_IMAGES.map((source) => ({
        source,
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      })),
      {
        // A day, not a year: these names carry no version.
        source: "/promo/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
      },
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/",
        has: [{ type: "host", value: "www.alkady.dev" }],
        destination: "https://alkady.dev/",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.alkady.dev" }],
        destination: "https://alkady.dev/:path*",
        permanent: true,
      },
      // Former experimental primary route — bookmarks / QA scripts land on `/`.
      {
        source: "/concept-v3-rebuild",
        destination: "/",
        permanent: true,
      },
      // The redesign was previewed at /v2 before it became the home page.
      {
        source: "/v2",
        destination: "/",
        permanent: true,
      },
      // Projects moved from /v2/work to /projects — keep old links (and any
      // indexed case-study URLs) resolving to the new route.
      {
        source: "/v2/work",
        destination: "/projects",
        permanent: true,
      },
      {
        source: "/v2/work/:slug",
        destination: "/projects/:slug",
        permanent: true,
      },
      RETIRED_VIDEO_REDIRECT,
      ...INTERNAL_PAGE_REDIRECTS,
    ];
  },
  async rewrites() {
    return [
      {
        source: "/opengraph-image",
        destination: "/share-home.jpg",
      },
    ];
  },
};

export default nextConfig;
