import { TABLES } from "@/content/year-2026";
import { mix, seededRandom } from "@/lib/year-2026/random";

/**
 * The map of the city. The visitor flies along the avenue, from the number 2026
 * at z = 0 towards negative z. One unit is roughly two metres.
 */

export interface Block {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  seed: number;
  /** Where the block starts, when it stands on top of another one. */
  base?: number;
}

/** Where each stop of the tour stands on the avenue. */
export const SITE = {
  apps: { from: -100, to: -245 },
  inbox: { x: 0, z: -355, clear: 27 },
  agents: { from: -455, to: -530 },
  machines: { from: -585, to: -715 },
  tables: { from: -752, to: -842, halfWidth: 66 },
  street: { from: -885, to: -1085 },
  github: { x: 25, z: -1215 },
} as const;

/** The first row of towers stands at `inner`, just behind the kerb of the avenue. */
const CITY = { inner: 21, columns: 10, front: 95, back: -1880, lot: 15 };
const COLUMNS = Array.from({ length: CITY.columns * 2 }, (_, index) => {
  const x = CITY.inner + Math.floor(index / 2) * CITY.lot;
  return index % 2 === 0 ? -x : x;
});

export type Digit = "2" | "0" | "6" | "7";

/** Width of each digit when it is 100 tall. */
const DIGIT_WIDTH: Record<Digit, number> = { "2": 75.9, "0": 83.4, "6": 76, "7": 74.8 };

interface DigitSite {
  x: number;
  z: number;
  /** Height of the ground under the digits. */
  base: number;
  height: number;
  gap: number;
}

/** Where a year stands. On an upright screen it breaks into two lines. */
export const DIGITS: Record<"2026" | "2027", Record<"wide" | "upright", DigitSite>> = {
  "2026": {
    wide: { x: 0, z: 40, base: 0, height: 60, gap: 6 },
    upright: { x: 0, z: 40, base: 0, height: 48, gap: 6 },
  },
  "2027": {
    wide: { x: 9, z: -1510, base: 38, height: 60, gap: 7 },
    upright: { x: 4, z: -1510, base: 40, height: 44, gap: 6 },
  },
};

export function digitLayout(year: "2026" | "2027", upright: boolean) {
  const { height, gap } = DIGITS[year][upright ? "upright" : "wide"];
  const digits = [...year] as Digit[];
  const lines = upright ? [digits.slice(0, 2), digits.slice(2)] : [digits];
  return lines.flatMap((line, row) => {
    const widths = line.map((digit) => (DIGIT_WIDTH[digit] * height) / 100);
    const total = widths.reduce((sum, width) => sum + width, gap * (line.length - 1));
    return line.map((digit, index) => ({
      digit,
      width: widths[index],
      x: -total / 2 + widths.slice(0, index).reduce((sum, width) => sum + width + gap, 0),
      y: (lines.length - 1 - row) * (height + gap),
    }));
  });
}

/** The hole of the first 0, which the camera flies through. */
export function gateway(upright: boolean) {
  const { x, z, base, height } = DIGITS["2026"][upright ? "upright" : "wide"];
  const zero = digitLayout("2026", upright)[1];
  return {
    x: x + zero.x + zero.width / 2,
    y: base + zero.y + height / 2,
    z,
    halfWidth: (17.6 * height) / 100,
    halfHeight: (30.8 * height) / 100,
  };
}

const between = (z: number, { from, to }: { from: number; to: number }, margin = 0) =>
  z <= from + margin && z >= to - margin;

function isFree(x: number, z: number, stacked: boolean): boolean {
  const reach = CITY.lot / 2 + 1;
  // The square with the 2026 towers, open to the visitor.
  if (z > -44 && Math.abs(x) < (stacked ? 74 : 132)) return false;
  if (Math.abs(z - DIGITS["2027"].wide.z) < 24 && Math.abs(x) < 175) return false;
  if (between(z, SITE.apps, 8) && Math.abs(x) < 38) return false;
  if (z <= SITE.agents.from + 46 && z >= SITE.agents.to - 8 && Math.abs(x) < 44) return false;
  if (z <= SITE.machines.from + 48 && z >= SITE.machines.to - 10 && Math.abs(x) < 46) return false;
  // The shops stand here, clear of the towers behind them.
  if (between(z, SITE.street) && Math.abs(x) < 24) return false;
  // An open square around the tower, so it can be seen from its feet to its roof.
  if (between(z, { from: SITE.street.to + 6, to: SITE.github.z - 20 }) && Math.abs(x) < 58) return false;
  // The square in front of the old quarter is open, so nothing hides the fall.
  if (z <= SITE.tables.from + 60 && z >= SITE.tables.to - 10 && Math.abs(x) < SITE.tables.halfWidth + reach) return false;
  return Math.hypot(x - SITE.inbox.x, z - SITE.inbox.z) >= SITE.inbox.clear + reach;
}

function heightAt(x: number, z: number, roll: number): number {
  const away = Math.min(1, Math.abs(x) / 110);
  let height = mix(9, 30, roll) + away * 34 * roll;
  if (roll > 0.93) height *= 1.5;
  if (z > -60) height *= 0.8;
  else if (between(z, { from: SITE.street.to, to: DIGITS["2027"].wide.z })) height *= 0.62;
  else if (between(z, { from: -262, to: -440 })) height *= 0.5;
  else if (between(z, SITE.tables, 34)) height *= 0.6;
  else if (between(z, SITE.street)) height = Math.abs(x) < 24 ? 26 + roll * 26 : height;
  return height;
}

export function cityBlocks(stacked: boolean): Block[] {
  const random = seededRandom(16);
  const blocks: Block[] = [];
  for (let z = CITY.front; z >= CITY.back; z -= CITY.lot) {
    for (const x of COLUMNS) {
      const [roll, width, depth, seed] = [random(), random(), random(), random()];
      if (!isFree(x, z, stacked)) continue;
      const near = between(z, SITE.street) && Math.abs(x) < 24;
      blocks.push({
        x,
        z,
        width: near ? 12 : mix(8, 12, width),
        depth: near ? 14 : mix(8, 12, depth),
        height: heightAt(x, z, roll),
        seed,
      });
    }
  }
  return blocks;
}

/** Upper parts of the taller towers, so the skyline is not a row of boxes. */
export function setbacks(blocks: readonly Block[]): Block[] {
  return blocks.flatMap((block) => {
    const { width, depth, height, seed } = block;
    if (height < 26 || seed < 0.3) return [];
    const lower = { ...block, base: height, width: width * 0.72, depth: depth * 0.72, height: height * 0.2 };
    if (height < 38 || seed < 0.6) return [lower];
    const upper = { ...lower, base: height * 1.2, width: width * 0.44, depth: depth * 0.44, height: height * 0.16 };
    return [lower, upper];
  });
}

/** Plant rooms, tanks and masts on the roofs. */
export function roofDetails(blocks: readonly Block[], tops: readonly Block[]): Block[] {
  const random = seededRandom(44);
  const covered = new Set(tops.map(({ x, z }) => `${x} ${z}`));
  const rooms = blocks.flatMap(({ x, z, width, depth, height, seed }) =>
    covered.has(`${x} ${z}`)
      ? []
      : Array.from({ length: 2 }, () => ({
          x: x + (random() - 0.5) * width * 0.5,
          z: z + (random() - 0.5) * depth * 0.5,
          width: 1.4 + random() * 2.4,
          depth: 1.4 + random() * 2.4,
          height: 0.8 + random() * 1.6,
          base: height,
          seed,
        })),
  );
  return [...rooms, ...masts(tops)];
}

export function masts(tops: readonly Block[]): Block[] {
  return tops
    .filter(({ base = 0, seed }) => base > 40 && seed > 0.45)
    .map((top) => ({
      ...top,
      base: (top.base ?? 0) + top.height,
      width: 0.4,
      depth: 0.4,
      height: 7 + top.seed * 9,
    }));
}

export const LAMP_SPACING = 22;

/** Street lamps on both sides of the avenue, wherever there is an avenue. */
export function lamps(): { x: number; z: number }[] {
  const places: { x: number; z: number }[] = [];
  for (let z = -LAMP_SPACING * 3; z > SITE.street.to; z -= LAMP_SPACING) {
    if (Math.hypot(z - SITE.inbox.z, 12) < SITE.inbox.clear) continue;
    if (z <= SITE.tables.from + 6 && z >= SITE.tables.to - 4) continue;
    // A lamp post in front of a phone or a machine only stands in the way.
    if ([SITE.apps, SITE.agents, SITE.machines].some((zone) => between(z, zone, 14))) continue;
    places.push({ x: -13.6, z }, { x: 13.6, z });
  }
  return places;
}

export interface TableBlock extends Block {
  kept: boolean;
  /** When the block falls, from 0 to 1, while the visitor watches. */
  release: number;
}

/** The old quarter: 893 small blocks, one for each table. 156 of them stay. */
export function tableBlocks(): TableBlock[] {
  const random = seededRandom(737);
  const { from, to, halfWidth } = SITE.tables;
  const cols = 38;
  const rows = Math.ceil(TABLES.before / cols);
  const order = Array.from({ length: TABLES.before }, (_, index) => ({ index, key: random() }))
    .sort((a, b) => a.key - b.key)
    .slice(0, TABLES.after);
  const kept = new Set(order.map(({ index }) => index));
  return Array.from({ length: TABLES.before }, (_, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    return {
      x: mix(-halfWidth, halfWidth, (col + 0.5) / cols),
      z: mix(from, to, (row + 0.5) / rows),
      width: mix(2, 2.7, random()),
      depth: mix(2, 2.7, random()),
      height: mix(2.6, 7.5, random()),
      seed: random(),
      kept: kept.has(index),
      release: 0.6 * (row / rows) + 0.4 * random(),
    };
  });
}
