import { describe, expect, it } from "vitest";

import { createQualityWatch } from "@/lib/year-2026/quality";

const LEVELS = 4;

/** Draws `frames` pictures on a device whose frame time depends on the level. */
function levelAfter(frames: number, frameTime: (level: number, frame: number) => number) {
  const watch = createQualityWatch(LEVELS, 24);
  let level = 0;
  for (let frame = 0; frame < frames; frame += 1) {
    level = watch(frameTime(level, frame)) ?? level;
  }
  return level;
}

describe("the quality watch", () => {
  it("keeps the best quality on a fast device, even with a few long frames", () => {
    expect(levelAfter(2000, (_, frame) => (frame % 10 === 0 ? 180 : 16))).toBe(0);
  });

  it("stops at the first level that is fast enough", () => {
    expect(levelAfter(2000, (level) => [40, 30, 20, 14][level])).toBe(2);
  });

  it("keeps the lowest level when it helps without being enough", () => {
    expect(levelAfter(2000, (level) => [80, 70, 55, 45][level])).toBe(3);
  });

  it("goes back to the best quality when the phone draws 30 pictures a second whatever it gets", () => {
    expect(levelAfter(2000, () => 33.3)).toBe(0);
  });
});
