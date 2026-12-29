/**
 * Writes how much happened on GitHub on each day of 2026, for the tower on /2026.
 *
 *   node scripts/update-year-2026-days.mjs
 *
 * Needs the GitHub CLI, signed in as the owner of the site: only the owner's own
 * account also counts the work in private repositories.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const QUERY = `query {
  viewer {
    contributionsCollection(from: "2026-01-01T00:00:00Z", to: "2026-12-31T23:59:59Z") {
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }
  }
}`;

const answer = JSON.parse(execFileSync("gh", ["api", "graphql", "-f", `query=${QUERY}`], { encoding: "utf8" }));
const days = answer.data.viewer.contributionsCollection.contributionCalendar.weeks
  .flatMap(({ contributionDays }) => contributionDays)
  .filter(({ date }) => date.startsWith("2026"));
if (days.length !== 365) throw new Error(`Expected 365 days, got ${days.length}`);

const counts = days.map(({ contributionCount }) => contributionCount);
const months = Array.from({ length: 12 }, (_, month) =>
  counts.filter((__, index) => Number(days[index].date.slice(5, 7)) === month + 1),
);
const file = path.join(ROOT, "src", "content", "year-2026-days.ts");
await fs.writeFile(
  file,
  `/** GitHub contributions on each day of 2026, one line a month. Written by scripts/update-year-2026-days.mjs. */
export const CONTRIBUTION_DAYS: readonly number[] = [
${months.map((month) => `  ${month.join(", ")},`).join("\n")}
];
`,
);
console.log(path.relative(ROOT, file), counts.reduce((sum, count) => sum + count, 0));
