export type SocialLink = {
  label: string;
  href: string;
};

export type Profile = {
  fullName: string;
  shortName: string;
  role: string;
  headline: string;
  summary: string;
  location: string;
  mobility: string;
  availability: {
    isAvailable: boolean;
    label: string;
  };
  socialLinks: SocialLink[];
};

export const profile: Profile = {
  fullName: "Abdalrhman Mohamed Alkady",
  shortName: "Abdalrhman M. Alkady",
  role: "Software Engineer",
  headline: "I build backends, APIs and integrations, and the apps that use them.",
  summary:
    "I’m Abdalrhman M. Alkady, a Software Engineer with a strong backend foundation. I build APIs, integrations, online stores and web products, and I work with teams to ship and support them.",
  location: "Egypt",
  mobility: "Open to remote work, or relocation to Saudi Arabia or the UAE",
  availability: {
    isAvailable: true,
    label: "Open to Software Engineer roles and selected projects",
  },
  socialLinks: [
    { label: "Email", href: "mailto:alkady2019@gmail.com" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/alkady22/" },
    { label: "GitHub", href: "https://github.com/Phoenix-H22/" },
  ],
};

export type EvidenceItem = {
  value: string;
  label: string;
  scope: string;
  tone: "credential" | "scale" | "reach";
};

export const evidence: EvidenceItem[] = [
  {
    value: "Top Rated · 100%",
    label: "Upwork Job Success Score",
    scope: "Freelance platform credential",
    tone: "credential",
  },
  {
    value: "200 · 20K · ~SAR 12M",
    label: "Merchants · avg monthly orders · order value (≈2–3 months)",
    scope: "Mohssilh",
    tone: "scale",
  },
  {
    value: "EGP 21M+",
    label: "Sales",
    scope: "Warqah Store",
    tone: "reach",
  },
];
