import { clamp01, mix } from "@/lib/year-2026/random";

/** The stops of the tour, in the order of the sections on the page. */
export const STOPS = [
  "arrival",
  "apps",
  "inbox",
  "agents",
  "machines",
  "tables",
  "street",
  "github",
  "dawn",
] as const;
export type StopId = (typeof STOPS)[number];

/** Where the camera rests when the visitor flies straight to a stop. */
export const RESTS: Record<StopId, number> = {
  arrival: 0,
  apps: 0.12,
  inbox: 0.5,
  agents: 0.3,
  machines: 0.24,
  tables: 0.12,
  street: 0.09,
  github: 0.2,
  dawn: 0.55,
};

/**
 * How far the visit goes on by itself after a button brought the visitor there:
 * the last right answer, the last machine, the last table to fall, the last week.
 */
export const VISITS: Record<StopId, number> = {
  arrival: 0,
  apps: 0.78,
  inbox: 0.5,
  agents: 0.62,
  machines: 0.74,
  tables: 0.7,
  street: 0.82,
  github: 0.72,
  dawn: 0.55,
};

type Point = readonly [x: number, y: number, z: number];

interface Key {
  /** Section number plus how far through that section the visitor is. */
  at: number;
  position: Point;
  target: Point;
  /** Fog density. Low in the air, higher in the streets. */
  fog: number;
}

const WIDE: readonly Key[] = [
  { at: 0, position: [38, 15, 200], target: [24, 19, 40], fog: 0.0026 },
  { at: 0.3, position: [-14, 23, 118], target: [-25, 30, 36], fog: 0.0026 },
  // Through the hole of the 0.
  { at: 0.55, position: [-26, 30, 42], target: [-20, 25, -70], fog: 0.0032 },
  { at: 0.8, position: [-8, 21, -22], target: [0, 14, -110], fog: 0.004 },
  { at: 1.12, position: [0, 14, -52], target: [1, 19, -150], fog: 0.0042 },
  { at: 1.36, position: [4, 11, -108], target: [3, 18, -190], fog: 0.0046 },
  { at: 1.7, position: [-3, 12, -172], target: [2, 20, -260], fog: 0.0044 },
  { at: 2.12, position: [-12, 46, -226], target: [2, 28, -355], fog: 0.0032 },
  { at: 2.55, position: [-34, 60, -258], target: [0, 32, -357], fog: 0.003 },
  { at: 2.88, position: [-40, 38, -372], target: [2, 22, -490], fog: 0.0036 },
  { at: 3.15, position: [-2, 19, -404], target: [1, 26, -500], fog: 0.004 },
  { at: 3.65, position: [2, 19, -412], target: [1, 26, -510], fog: 0.004 },
  { at: 4.05, position: [6, 10, -566], target: [-10, 12, -630], fog: 0.0046 },
  { at: 4.24, position: [8, 10, -594], target: [-14, 12, -636], fog: 0.0046 },
  { at: 4.48, position: [4, 14, -629], target: [18, 16, -666], fog: 0.0042 },
  { at: 4.7, position: [5, 13, -661], target: [-21, 15, -703], fog: 0.0042 },
  { at: 5.08, position: [0, 44, -696], target: [0, 0, -790], fog: 0.0034 },
  { at: 5.6, position: [14, 40, -712], target: [0, 0, -794], fog: 0.0032 },
  { at: 6, position: [2, 13, -856], target: [0, 13, -920], fog: 0.0044 },
  { at: 6.4, position: [-2, 11, -926], target: [1, 13, -1010], fog: 0.0044 },
  // Slower here: this is where the visitor reads the gate.
  { at: 6.66, position: [0, 13, -1014], target: [0, 26, -1082], fog: 0.004 },
  { at: 6.86, position: [1, 14, -1030], target: [0, 27, -1082], fog: 0.004 },
  // Under the gate, and up along the tower.
  { at: 7.02, position: [-1, 8, -1086], target: [11, 20, -1200], fog: 0.0036 },
  { at: 7.16, position: [-9, 13, -1134], target: [16, 27, -1215], fog: 0.0032 },
  { at: 7.35, position: [-13, 44, -1138], target: [15, 49, -1215], fog: 0.003 },
  { at: 7.5, position: [-10, 86, -1126], target: [14, 86, -1215], fog: 0.0028 },
  { at: 7.72, position: [-6, 88, -1024], target: [9, 68, -1215], fog: 0.0026 },
  { at: 8.4, position: [0, 66, -1264], target: [0, 54, -1660], fog: 0.0019 },
  { at: 9, position: [0, 92, -1310], target: [0, 70, -1760], fog: 0.0016 },
];

/**
 * On an upright screen the camera stands further back, and stops in front of
 * one app or machine at a time. A new `at` adds a key, null takes one out.
 */
const TALL: Record<string, Partial<Omit<Key, "at">> | null> = {
  0: { position: [0, 34, 226], target: [0, 47, 40] },
  0.3: { position: [12, 66, 122], target: [20, 76, 36] },
  0.55: { position: [20.7, 78, 42], target: [15, 60, -70] },
  0.8: { position: [7, 40, -26], target: [-4, 18, -120] },
  1.12: { position: [5, 15, -80], target: [-16, 17, -134] },
  1.3: { position: [-5, 13, -112], target: [16, 17, -163] },
  1.36: null,
  1.5: { position: [5, 13, -141], target: [-16, 17, -192] },
  1.7: { position: [-5, 13, -170], target: [16, 17, -221] },
  2.12: { position: [-10, 56, -214], target: [2, 28, -355] },
  2.55: { position: [-34, 74, -226], target: [0, 32, -357] },
  // One screen at a time, close enough to read it.
  3.15: { position: [-21, 24, -424], target: [-28, 25, -490] },
  3.36: { position: [-21, 24, -428], target: [-28, 25, -490] },
  3.5: { position: [21, 24, -437], target: [28, 25, -503] },
  3.65: { position: [21, 24, -441], target: [28, 25, -503] },
  3.84: { position: [0, 18, -486], target: [-6, 14, -600] },
  // Straight in front of each machine, far enough back to see all of it.
  4.05: { position: [16, 13, -568], target: [-15, 14, -634] },
  4.24: { position: [17, 13, -578], target: [-20, 14, -638] },
  4.48: { position: [-3, 14, -616], target: [23.5, 14, -665] },
  4.7: { position: [-1, 14, -656], target: [-22, 14, -702] },
  5.08: { position: [0, 62, -684], target: [0, 0, -790] },
  5.6: { position: [10, 58, -700], target: [0, 0, -794] },
  6: { position: [1, 13, -846], target: [0, 13, -920] },
  6.66: { position: [0, 13, -1006], target: [0, 26, -1082] },
  6.86: { position: [0, 13, -1018], target: [0, 26, -1082] },
  7.16: { position: [4, 15, -1122], target: [23, 27, -1215] },
  7.35: { position: [0, 45, -1118], target: [23, 47, -1215] },
  7.5: { position: [-1, 84, -1110], target: [23, 84, -1215] },
  7.72: { position: [-2, 86, -1010], target: [13, 58, -1215] },
};

const tall: readonly Key[] = [
  ...WIDE.filter(({ at }) => TALL[at] === undefined),
  ...Object.entries(TALL).flatMap(([at, change]) => {
    if (!change) return [];
    const base = WIDE.findLast((key) => key.at <= Number(at))!;
    return [{ ...base, ...change, at: Number(at) }];
  }),
].sort((a, b) => a.at - b.at);

/** Cubic Hermite with slopes from the neighbours, so the flight never jerks. */
function hermite(values: readonly [number, number, number, number], times: readonly number[], t: number) {
  const span = times[2] - times[1];
  const before = times[2] - times[0] || span;
  const after = times[3] - times[1] || span;
  const slopeIn = ((values[2] - values[0]) / before) * span;
  const slopeOut = ((values[3] - values[1]) / after) * span;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * values[1] +
    (t3 - 2 * t2 + t) * slopeIn +
    (-2 * t3 + 3 * t2) * values[2] +
    (t3 - t2) * slopeOut
  );
}

export interface View {
  position: [number, number, number];
  target: [number, number, number];
  fog: number;
}

export function viewAt(progress: number, upright: boolean): View {
  const keys = upright ? tall : WIDE;
  const at = Math.min(Math.max(progress, 0), STOPS.length);
  let index = 0;
  while (index < keys.length - 2 && at > keys[index + 1].at) index += 1;
  const four = [
    keys[Math.max(0, index - 1)],
    keys[index],
    keys[index + 1],
    keys[Math.min(keys.length - 1, index + 2)],
  ];
  const times = four.map((key) => key.at);
  const t = clamp01((at - times[1]) / (times[2] - times[1]));
  const axis = (part: "position" | "target", place: 0 | 1 | 2) =>
    hermite(
      [four[0][part][place], four[1][part][place], four[2][part][place], four[3][part][place]],
      times,
      t,
    );
  return {
    position: [axis("position", 0), Math.max(5, axis("position", 1)), axis("position", 2)],
    target: [axis("target", 0), axis("target", 1), axis("target", 2)],
    fog: mix(four[1].fog, four[2].fog, t),
  };
}

/** Which section a scroll position is in, and how far through it. */
export function progressAt(scroll: number, starts: readonly number[], end: number): number {
  if (scroll <= starts[0]) return 0;
  for (let index = starts.length - 1; index >= 0; index -= 1) {
    if (scroll < starts[index]) continue;
    const next = starts[index + 1] ?? end;
    return index + clamp01((scroll - starts[index]) / Math.max(1, next - starts[index]));
  }
  return 0;
}
