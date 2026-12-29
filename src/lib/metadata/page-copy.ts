import { AGENTS_IN_PRODUCTION, APPS, MACHINES, TABLES } from "@/content/year-2026";
import { ORBIT_COUNTS, type OrbitSystem } from "@/lib/portfolio/projects/orbit-systems";
import { RECRUITER_PROFILE } from "@/lib/portfolio/recruiter-profile";

/**
 * Page titles, descriptions and share image texts. Page metadata, structured
 * data, the cards served to link unfurlers and `document.title` on `/projects`
 * all read them from here, so the same page never has two descriptions.
 */

const { name: AUTHOR } = RECRUITER_PROFILE;
const COUNTS = `${ORBIT_COUNTS.total} systems built, ${ORBIT_COUNTS.live} live today`;

export const HOME_TITLE = `${AUTHOR}, Software Engineer`;
export const HOME_DESCRIPTION = `Software engineer in Egypt. I build backends, APIs and integrations, and the web and mobile apps that use them. ${COUNTS}.`;

export const PROJECTS_INDEX_TITLE = `Projects by ${AUTHOR}`;
export const PROJECTS_INDEX_DESCRIPTION = `${COUNTS}: online stores, payments, messaging, smart lockers and mobile apps. Each has a case study.`;

export const YEAR_2026_TITLE = `The city I built in 2026, by ${AUTHOR}`;
export const YEAR_2026_DESCRIPTION = `Fly through my year as a 3D city: ${APPS.length} mobile apps, ${AGENTS_IN_PRODUCTION.length} AI agents, ${MACHINES.length} connected machines and a CRM database cut from ${TABLES.before} tables to ${TABLES.after}.`;

export function projectPageTitle({ name }: Pick<OrbitSystem, "name">): string {
  return `${name}, case study by ${AUTHOR}`;
}

export function projectPageDescription({
  summary,
  myPart,
}: Pick<OrbitSystem, "summary" | "myPart">): string {
  return `${summary} ${myPart}`;
}

export function projectImageAlt({ name }: Pick<OrbitSystem, "name">): string {
  return `${name}, by ${AUTHOR}`;
}
