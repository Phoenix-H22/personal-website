import type { Metadata } from "next";
import { Geist, IBM_Plex_Mono } from "next/font/google";

import { HOME_DESCRIPTION, HOME_TITLE } from "@/lib/metadata/page-copy";
import { getSiteUrl } from "@/lib/metadata/site";
import { homeSocialImagePath, socialJpeg } from "@/lib/metadata/social-image";
import { getMotionBootstrapScript } from "@/lib/motion-preference";
import "@/styles/globals.css";

const geist = Geist({
  display: "swap",
  subsets: ["latin"],
  variable: "--font-geist",
});

const plexMono = IBM_Plex_Mono({
  display: "swap",
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: {
    default: HOME_TITLE,
    template: "%s | Abdalrhman M. Alkady",
  },
  description: HOME_DESCRIPTION,
  applicationName: "Abdalrhman M. Alkady",
  authors: [{ name: "Abdalrhman Mohamed Alkady" }],
  creator: "Abdalrhman Mohamed Alkady",
  alternates: {
    canonical: "/",
  },
  keywords: [
    "software engineer",
    "backend engineer",
    "Laravel engineer",
    "Node.js engineer",
    "SaaS development",
    "systems integration",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    siteName: "Abdalrhman M. Alkady",
    images: [socialJpeg(homeSocialImagePath(), HOME_TITLE)],
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [socialJpeg(homeSocialImagePath(), HOME_TITLE)],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      className={`${geist.variable} ${plexMono.variable}`}
      lang="en"
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: getMotionBootstrapScript() }}
        />
      </head>
      {/* Browser extensions (e.g. Grammarly) inject attributes onto <body>
          before hydration; suppress the resulting attribute-mismatch warning. */}
      <body suppressHydrationWarning>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
