import { clamp01, mix, smooth } from "@/lib/year-2026/random";

/**
 * How the picture is moved and scaled so that what matters stands in the free
 * part of the screen: under the menu, and above or beside the words. Every
 * number is a share of the height or width of the screen.
 */

/** What the page leaves free, measured on the page itself. */
export interface Rooms {
  /** Where the menu ends. */
  menu: number;
  /** Where the words of each stop begin. */
  words: readonly number[];
  /** Where the controls at the foot of the screen begin. */
  controls: number;
}

export interface Framing {
  scale: number;
  /** How far the picture moves to the right and down, before it is scaled. */
  x: number;
  y: number;
}

interface Subject {
  /** The part of the flight in which this is what the visitor looks at. */
  from: number;
  to: number;
  /** Where it stands in the picture of an upright screen before any scaling. */
  top: number;
  bottom: number;
  /** How much larger than drawn it may become where there is room. */
  largest?: number;
  /** The words of this stop stand below it. Without a stop only the controls do. */
  stop?: number;
}

/** Measured on a screen of 360 by 780. */
const SUBJECTS: readonly Subject[] = [
  { from: 0, to: 0.26, top: 0.14, bottom: 0.635, stop: 0 },
  { from: 1.08, to: 1.72, top: 0.1, bottom: 0.6, stop: 1, largest: 1.12 },
  { from: 2.12, to: 2.6, top: 0.19, bottom: 0.54, stop: 2 },
  { from: 3.08, to: 3.66, top: 0.145, bottom: 0.54, stop: 3 },
  { from: 4.05, to: 4.26, top: 0.215, bottom: 0.535, stop: 4 },
  { from: 4.46, to: 4.72, top: 0.155, bottom: 0.6, stop: 4 },
  { from: 5.12, to: 5.62, top: 0.1, bottom: 0.56, stop: 5 },
  { from: 6.1, to: 6.56, top: 0.14, bottom: 0.55, stop: 6 },
  { from: 6.76, to: 6.9, top: 0.05, bottom: 0.56 },
  { from: 7.14, to: 7.5, top: 0.1, bottom: 0.56, stop: 7 },
  { from: 7.7, to: 7.78, top: 0.095, bottom: 0.6, stop: 7 },
  { from: 8.3, to: 9, top: 0.09, bottom: 0.54, stop: 8 },
];

const AIR = 0.018;
/** The shape of the screen the upright flight was drawn for. */
const DRAWN_FOR = 0.46;

function fit({ top, bottom, stop, largest: own }: Subject, rooms: Rooms, aspect: number): Framing {
  const from = rooms.menu + AIR;
  const to = (stop === undefined ? rooms.controls : rooms.words[stop]) - AIR;
  // A wider screen, such as a tablet, has room for a larger picture.
  const largest = Math.min(1.3, Math.max(1, aspect / DRAWN_FOR) * (own ?? 1));
  const scale = Math.min(largest, Math.max(0.45, (to - from) / (bottom - top)));
  const spare = Math.max(0, to - from - (bottom - top) * scale);
  // Where there is room to choose, it keeps the place it was drawn at.
  const start = Math.min(from + spare, Math.max(from, top));
  return { scale, x: 0, y: start - top * scale };
}

const blend = (a: Framing, b: Framing, t: number): Framing => ({
  scale: mix(a.scale, b.scale, t),
  x: mix(a.x, b.x, t),
  y: mix(a.y, b.y, t),
});

export function uprightFraming(progress: number, rooms: Rooms, aspect: number): Framing {
  const next = SUBJECTS.findIndex(({ to }) => progress <= to);
  const subject = SUBJECTS[next < 0 ? SUBJECTS.length - 1 : next];
  const there = fit(subject, rooms, aspect);
  if (next <= 0 || progress >= subject.from) return there;
  const before = SUBJECTS[next - 1];
  return blend(fit(before, rooms, aspect), there, smooth(before.to, subject.from, progress));
}

/** A phone on its side: the words need the left, and a number as wide as the city needs more of it. */
export function sidewaysFraming(progress: number, small: boolean): Framing {
  // On the smallest ones the site keeps its bar at the foot, so the city moves up.
  const beside = small ? { scale: 0.8, x: 0.25, y: 0 } : { scale: 1, x: 0.16, y: 0.05 };
  const number = small ? { scale: 0.62, x: 0.27, y: 0.02 } : { scale: 0.8, x: 0.235, y: 0.12 };
  // The names of the channels reach far to both sides of the tower.
  const inbox = small ? { scale: 0.74, x: 0.27, y: 0.02 } : { scale: 0.86, x: 0.23, y: 0.06 };
  const start = 1 - smooth(0.26, 0.55, progress);
  const channels = smooth(1.85, 2.1, progress) * (1 - smooth(2.7, 3, progress));
  return blend(
    blend(beside, inbox, channels),
    number,
    Math.max(start, smooth(7.9, 8.3, progress)),
  );
}

/** One between `from` and `to`, with a slow way in and out. */
const during = (progress: number, from: number, to: number) =>
  smooth(from - 0.25, from, progress) * (1 - smooth(to, to + 0.25, progress));

/** A laptop, a desktop or a tablet on its side: the words stand at the lower left. */
export function wideFraming(progress: number, width: number, height: number): Framing {
  const usual = { scale: 1, x: 0.1, y: -0.02 };
  // The heading would lie over the first column of answers. On a tablet it is as
  // wide as half the screen, so there the towers stand above it instead.
  const tablet = clamp01((1.58 - width / height) / 0.12);
  const agents = blend({ scale: 0.9, x: 0.17, y: -0.02 }, { scale: 0.8, x: 0.14, y: -0.19 }, tablet);
  // In a low window everything is wider, and comes closer to the words.
  const low = clamp01((720 - height) / 100);
  const aside = { scale: 0.88, x: 0.16, y: 0.02 };
  const beside = Math.max(during(progress, 4.05, 4.8), smooth(7.85, 8.2, progress)) * low;
  // The heading stands in front of the old quarter, so its middle moves away from it.
  const quarter = blend(usual, { scale: 0.94, x: 0.19, y: -0.02 }, during(progress, 5.1, 5.65));
  // Here the last heading would touch the first digit of the new year.
  const year = blend(quarter, { scale: 0.92, x: 0.15, y: -0.01 }, smooth(7.85, 8.25, progress));
  return blend(blend(year, agents, during(progress, 3.05, 3.7)), aside, beside);
}
