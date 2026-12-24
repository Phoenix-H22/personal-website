export interface BriefChapter {
  kicker: string;
  title: string;
  lines?: readonly string[];
  kind?: "proof" | "cta";
}

interface BriefSource {
  total: number;
  live: number;
  /** Names of his own products, in list order. */
  ownProducts: readonly string[];
}

const NUMBER_WORDS = ["None", "One", "Two", "Three", "Four", "Five", "Six"] as const;
const listFormat = new Intl.ListFormat("en-GB", { type: "conjunction" });

/** Six beats of 10 seconds: who, projects, numbers, stack, how I work, contact. */
export function getBriefChapters({
  total,
  live,
  ownProducts,
}: BriefSource): readonly BriefChapter[] {
  const own = NUMBER_WORDS[ownProducts.length] ?? ownProducts.length;

  return [
    {
      kicker: "Who I am",
      title: "Software Engineer in Egypt.",
      lines: [
        "I build backends, APIs and integrations, and the web and mobile apps that use them.",
        "Open to remote work, or relocation to Saudi Arabia or the UAE.",
      ],
    },
    {
      kicker: "What I have built",
      title: `${total} systems built, ${live} live today.`,
      lines: [
        `${own} of them are my own products: ${listFormat.format(ownProducts)}.`,
      ],
    },
    {
      kicker: "Proof in production",
      title: "Real systems. Real load.",
      kind: "proof",
    },
    {
      kicker: "Stack",
      title: "Laravel, Node.js, Vue and Flutter.",
      lines: [
        "Also Python, React, Next.js, MySQL, PostgreSQL, Redis, MQTT and Docker.",
      ],
    },
    {
      kicker: "How I work",
      title: "I go and find the answer.",
      lines: [
        "The docs, the source, the actual error, not the first search result.",
        "I'm early in my career and I lean into it.",
      ],
    },
    {
      kicker: "Let's talk",
      title: "Bring me the hard part.",
      kind: "cta",
    },
  ];
}
