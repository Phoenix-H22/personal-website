import { portfolioAssets } from "@/content/portfolio-assets";

export type ContentAsset = {
  src: string;
  alt: string;
} | null;

export type EducationEntry = {
  id: string;
  institution: string;
  institutionShortName: string;
  logo: ContentAsset;
  /** Null when there is no degree to name, for example a secondary school. */
  degree: string | null;
  fieldOfStudy: string | null;
  startDate: string;
  endDate: string;
  location: string;
  summary: string;
  highlights: string[];
  /** Overall university result. Never the graduation project grade. */
  grade: string | null;
  link: string | null;
  featured: boolean;
  sortOrder: number;
};

/** Owner decision, 24 December 2026. A+ belongs only to the graduation project. */
export const UNIVERSITY_RESULT = "A with Honors";

export const GRADUATION_PROJECT = {
  title: "Virtual Clinic / Dr. Robot",
  grade: "A+",
} as const;

/** Oldest first. This is the order of the two-step route in the Education section. */
export const education: EducationEntry[] = [
  {
    id: "obour-stem-school",
    institution: "Obour STEM School",
    institutionShortName: "Obour STEM",
    logo: {
      src: portfolioAssets.education.obourStem,
      alt: "Obour STEM School",
    },
    degree: null,
    fieldOfStudy: null,
    startDate: "2018-09",
    endDate: "2021-06",
    location: "Obour, Egypt",
    summary:
      "Built an early foundation in scientific problem-solving, engineering competitions, teamwork, and practical software development.",
    highlights: [
      "Scientific problem-solving and engineering competitions",
      "Teamwork and practical software development",
    ],
    grade: null,
    link: null,
    featured: true,
    sortOrder: 1,
  },
  {
    id: "university-of-sadat-city",
    institution: "University of Sadat City",
    institutionShortName: "USC",
    logo: {
      src: portfolioAssets.education.universityOfSadatCity,
      alt: "University of Sadat City",
    },
    degree: "Bachelor of Computers and Artificial Intelligence",
    fieldOfStudy: "Faculty of Computers and Artificial Intelligence",
    startDate: "2021-09",
    endDate: "2025-08",
    location: "Sadat City, Egypt",
    summary:
      "Studied computer science and artificial intelligence, and finished with the Virtual Clinic / Dr. Robot graduation project.",
    highlights: [
      UNIVERSITY_RESULT,
      `Graduation project graded ${GRADUATION_PROJECT.grade}: ${GRADUATION_PROJECT.title}`,
    ],
    grade: UNIVERSITY_RESULT,
    link: null,
    featured: true,
    sortOrder: 2,
  },
];

/** Compact public wording for dense UI. */
export const EDUCATION_COMPACT_UNIVERSITY_RESULT = `${UNIVERSITY_RESULT} · Graduation project graded ${GRADUATION_PROJECT.grade}`;

export const LANGUAGES = ["Arabic", "English"] as const;
