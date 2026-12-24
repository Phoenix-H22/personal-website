import { ORBIT_COUNTS } from "@/lib/portfolio/projects/orbit-systems";

export const ADAPTIVE_HERO_CONTENT = {
  identity: "SOFTWARE ENGINEER",
  // Retained for the content contract/test. The hero now renders a single,
  // minimal eyebrow (identity only) on every breakpoint, so this tail is not
  // shown in the UI.
  eyebrow: "BUILDING PRODUCTION SOFTWARE SINCE 2021",
  name: "Abdalrhman M. Alkady",
  location:
    "Based in Egypt. Open to remote work, or relocation to Saudi Arabia or the UAE.",
  stack:
    "Laravel, PHP, Node.js, Python, MySQL, PostgreSQL, Redis, Vue, React, Next.js, Flutter, Docker",
  proof: [
    `${ORBIT_COUNTS.total} systems built`,
    `${ORBIT_COUNTS.live} live today`,
    `${ORBIT_COUNTS.own} products of my own`,
    "20K average monthly orders at Mohssilh",
  ],
  // Desktop/tablet presence: short stacked belief lines under the name.
  statement: [
    "I learn the system,",
    "choose what fits,",
    "and ship what survives production.",
  ],
  summary:
    "I build production software across SaaS, commerce, payments, integrations, and connected systems.",
  // Desktop/tablet supporting line under the statement — small, regular weight.
  support:
    "Software Engineer with a strong backend foundation — delivering web products, APIs, and integrations, and using AI to move faster without outsourcing the thinking.",
  // Mobile-only: one compact paragraph (belief + scope + AI) so the phone
  // hero stays simple. Desktop uses `statement` + `support` instead.
  manifesto:
    "I learn the system, choose what fits, and ship what survives production — a Software Engineer building across SaaS, commerce, payments, integrations, and connected systems, using AI to move faster without outsourcing the thinking.",
  fundamentals:
    "Built before AI became a daily development tool. Now I use research, automation, and AI to move faster — without outsourcing the thinking.",
} as const;
