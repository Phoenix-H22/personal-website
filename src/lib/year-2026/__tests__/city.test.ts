import { describe, expect, it } from "vitest";

import { CONTRIBUTIONS } from "@/content/year-2026";
import { CONTRIBUTION_DAYS } from "@/content/year-2026-days";
import { WEEKS, answersRightAt, appInView, contributionsAt, placeOfDay, tablesStanding } from "@/lib/year-2026/city/live";
import { cityBlocks, gateway, setbacks, tableBlocks } from "@/lib/year-2026/city/plan";
import { RESTS, STOPS, progressAt, viewAt } from "@/lib/year-2026/city/track";

const at = (stop: (typeof STOPS)[number], through: number) => STOPS.indexOf(stop) + through;
const LAYOUTS = [
  { name: "wide", upright: false },
  { name: "upright", upright: true },
];

describe("the old quarter", () => {
  it("has one block for each of the 893 tables and keeps 156", () => {
    const blocks = tableBlocks();
    expect(blocks).toHaveLength(893);
    expect(blocks.filter(({ kept }) => kept)).toHaveLength(156);
  });

  it("counts down from 893 to 156 and never up", () => {
    const counts = Array.from({ length: 41 }, (_, step) => tablesStanding(at("tables", step / 40)));
    expect(counts[0]).toBe(893);
    expect(counts[40]).toBe(156);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
    expect(tablesStanding(at("tables", RESTS.tables))).toBeGreaterThan(850);
  });
});

it("shows the agent's real results before and after", () => {
  expect(answersRightAt(at("agents", 0))).toBe(2);
  expect(answersRightAt(at("agents", 0.95))).toBe(14);
});

describe("the year on GitHub", () => {
  it("gives every day of 2026 its own window on 53 floors", () => {
    const places = CONTRIBUTION_DAYS.map((_, day) => placeOfDay(day));
    expect(new Set(places.map(({ week, weekday }) => `${week} ${weekday}`)).size).toBe(365);
    expect(WEEKS).toBe(53);
    // 4 October 2026 was a Sunday.
    expect(placeOfDay(276).weekday).toBe(0);
  });

  it("counts up from nothing to the whole year", () => {
    const counts = Array.from({ length: 41 }, (_, step) => contributionsAt(at("github", step / 40)));
    expect(counts[0]).toBe(0);
    expect(counts[40]).toBe(CONTRIBUTIONS);
    expect(counts).toEqual([...counts].sort((a, b) => a - b));
  });
});

describe.each(LAYOUTS)("the $name flight", ({ upright }) => {
  it("never flies through a building", () => {
    const blocks = cityBlocks(upright);
    blocks.push(...setbacks(blocks));
    // The two agent towers, with their entrance halls.
    blocks.push(
      { x: -29, z: -499, width: 32, depth: 24, height: 60, seed: 0 },
      { x: 29, z: -512, width: 32, depth: 24, height: 60, seed: 0 },
    );
    const crashes: string[] = [];
    for (let progress = 0; progress <= STOPS.length; progress += 0.01) {
      const [x, y, z] = viewAt(progress, upright).position;
      const hit = blocks.some(
        (block) =>
          y < (block.base ?? 0) + block.height + 1 &&
          Math.abs(x - block.x) < block.width / 2 + 1 &&
          Math.abs(z - block.z) < block.depth / 2 + 1,
      );
      if (hit) crashes.push(progress.toFixed(2));
    }
    expect(crashes).toEqual([]);
  });

  it("goes through the hole of the 0 in 2026", () => {
    const hole = gateway(upright);
    const inside = Array.from({ length: 1001 }, (_, step) => viewAt(step / 1000, upright).position).filter(
      ([, , z]) => Math.abs(z - hole.z) <= 8,
    );
    expect(inside.length).toBeGreaterThan(0);
    for (const [x, y] of inside) {
      expect(Math.abs(x - hole.x)).toBeLessThan(hole.halfWidth - 2.5);
      expect(Math.abs(y - hole.y)).toBeLessThan(hole.halfHeight - 2.5);
    }
  });

  it("passes the four apps in order", () => {
    const seen = Array.from({ length: 101 }, (_, step) => appInView(at("apps", step / 100), upright));
    expect([...new Set(seen)]).toEqual([0, 1, 2, 3]);
  });
});

it("turns the scroll position into a stop and how far through it is", () => {
  const starts = [0, 1000, 3000];
  expect(progressAt(-50, starts, 4000)).toBe(0);
  expect(progressAt(500, starts, 4000)).toBe(0.5);
  expect(progressAt(2000, starts, 4000)).toBe(1.5);
  expect(progressAt(9000, starts, 4000)).toBe(3);
});
