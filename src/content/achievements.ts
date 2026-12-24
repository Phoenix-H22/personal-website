import { GRADUATION_PROJECT, UNIVERSITY_RESULT } from "@/content/education";

export type Achievement = {
  id: string;
  kind: "certificate" | "academic-result";
  title: string;
  organization: string | null;
  date: string | null;
  summary: string;
  proof: string | null;
  logo: null;
  featured: boolean;
};

export const achievements: Achievement[] = [
  {
    id: "cnss",
    kind: "certificate",
    title: "ICSI CNSS Certified Network Security Specialist",
    organization: "ICSI",
    date: null,
    summary: "Network security specialist certification.",
    proof: null,
    logo: null,
    featured: false,
  },
  {
    id: "csfpc",
    kind: "certificate",
    title: "Cyber Security Foundation (CSFPC)",
    organization: null,
    date: null,
    summary: "Cyber security foundation professional certificate.",
    proof: null,
    logo: null,
    featured: false,
  },
  {
    id: "nanodegree-intro-programming",
    kind: "certificate",
    title: "Introduction to Programming Nanodegree, Udacity and MCIT",
    organization: "Udacity and MCIT",
    date: null,
    summary: "Introductory programming nanodegree.",
    proof: null,
    logo: null,
    featured: false,
  },
  {
    id: "aws-academy-cloud-foundations",
    kind: "certificate",
    title: "AWS Academy Cloud Foundations",
    organization: "AWS Academy",
    date: null,
    summary: "Cloud foundations coursework.",
    proof: null,
    logo: null,
    featured: false,
  },
  {
    id: "graduation-project-a-plus",
    kind: "academic-result",
    title: `${GRADUATION_PROJECT.title}, graded ${GRADUATION_PROJECT.grade}`,
    organization: "University of Sadat City",
    date: "2025-08",
    summary:
      `Graduation project. Separate from the overall university result (${UNIVERSITY_RESULT}).`,
    proof: null,
    logo: null,
    featured: true,
  },
  {
    id: "university-cumulative-honors",
    kind: "academic-result",
    title: UNIVERSITY_RESULT,
    organization: "University of Sadat City",
    date: "2025-08",
    summary:
      "Overall bachelor's program result. Not the graduation-project grade.",
    proof: null,
    logo: null,
    featured: true,
  },
];

export const certificates = achievements.filter(
  (achievement) => achievement.kind === "certificate",
);
