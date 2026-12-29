import { APPS, EVALS, TABLES } from "@/content/year-2026";
import { CONTRIBUTION_DAYS } from "@/content/year-2026-days";
import { SITE, tableBlocks } from "@/lib/year-2026/city/plan";
import { STOPS, viewAt } from "@/lib/year-2026/city/track";
import { clamp01, mix, smooth } from "@/lib/year-2026/random";

/**
 * What the city shows at each point of the flight. The drawing and the numbers
 * in the text both ask here, so they always agree.
 */

/** A block starts to fall at `fall * FALL_REACH = release` and needs FALL_LENGTH. */
export const FALL_REACH = 1.22;
export const FALL_LENGTH = 0.2;

export const PHONE_SPACING = 29;
export const phoneZ = (index: number) => SITE.apps.from - 34 - index * PHONE_SPACING;

const into = (progress: number, stop: (typeof STOPS)[number]) => progress - STOPS.indexOf(stop);

export const fallAt = (progress: number) => smooth(0.08, 0.6, into(progress, "tables"));

const releases = tableBlocks()
  .filter(({ kept }) => !kept)
  .map(({ release }) => release);

export function tablesStanding(progress: number): number {
  const reach = fallAt(progress) * FALL_REACH - FALL_LENGTH / 2;
  return TABLES.before - releases.filter((release) => release < reach).length;
}

/** `local` is how far the visitor is through the section about the agents. */
export const answersRight = (local: number) =>
  Math.round(mix(EVALS.whyBefore.passed, EVALS.whyAfter.passed, smooth(0.12, 0.36, local)));

export const answersRightAt = (progress: number) => answersRight(into(progress, "agents"));

/** 1 January 2026 was a Thursday, and a week on GitHub begins on Sunday. */
const FIRST_WEEKDAY = 4;
export const placeOfDay = (day: number) => ({
  week: Math.floor((day + FIRST_WEEKDAY) / 7),
  weekday: (day + FIRST_WEEKDAY) % 7,
});
export const WEEKS = placeOfDay(CONTRIBUTION_DAYS.length - 1).week + 1;

/** How many floors of the tower are lit, with the part of the one being lit. */
export const weeksBuilt = (local: number) => clamp01((local - 0.08) / 0.52) * WEEKS;

export function contributionsAt(progress: number): number {
  const built = weeksBuilt(into(progress, "github"));
  return CONTRIBUTION_DAYS.reduce((sum, count, day) => {
    const { week, weekday } = placeOfDay(day);
    return week + weekday / 7 < built ? sum + count : sum;
  }, 0);
}

/** The machine the camera stands in front of, from the way through its section. */
export const machineInView = (local: number) => (local < 0.32 ? 0 : local < 0.58 ? 1 : 2);

/** The app the camera is about to pass. */
export function appInView(progress: number, upright: boolean): number {
  const { position } = viewAt(progress, upright);
  const ahead = upright ? 38 : 34;
  const next = APPS.findIndex((_, index) => phoneZ(index) < position[2] - ahead);
  return next < 0 ? APPS.length - 1 : next;
}
