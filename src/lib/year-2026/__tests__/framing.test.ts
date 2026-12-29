import { describe, expect, it } from "vitest";

import { uprightFraming, wideFraming, type Rooms } from "@/lib/year-2026/city/framing";

const words = (share: number) => Array.from({ length: 9 }, () => share);
/** Where the flowers machine stands on a phone of 360 by 780. */
const MACHINE = { at: 4.6, top: 0.155, bottom: 0.6 };

function edges(rooms: Rooms, aspect: number) {
  const { scale, y } = uprightFraming(MACHINE.at, rooms, aspect);
  return { top: MACHINE.top * scale + y, bottom: MACHINE.bottom * scale + y, scale };
}

describe("the picture on a wide screen", () => {
  it.each([
    [1440, 900],
    [1180, 820],
    [1280, 600],
  ])("moves without a jump at %i by %i", (width, height) => {
    for (let progress = 0; progress < 9; progress += 0.01) {
      const a = wideFraming(progress, width, height);
      const b = wideFraming(progress + 0.01, width, height);
      expect(Math.abs(a.scale - b.scale)).toBeLessThan(0.02);
      expect(Math.abs(a.x - b.x)).toBeLessThan(0.02);
      expect(Math.abs(a.y - b.y)).toBeLessThan(0.02);
    }
  });
});

describe("the picture on an upright screen", () => {
  it.each([
    { name: "a tall phone", rooms: { menu: 0.08, controls: 0.78, words: words(0.55) }, aspect: 0.46 },
    { name: "a short phone", rooms: { menu: 0.1, controls: 0.7, words: words(0.38) }, aspect: 0.56 },
    { name: "a tablet", rooms: { menu: 0.06, controls: 0.88, words: words(0.68) }, aspect: 0.75 },
  ])("keeps a machine between the menu and the words on $name", ({ rooms, aspect }) => {
    const { top, bottom } = edges(rooms, aspect);
    expect(top).toBeGreaterThan(rooms.menu);
    expect(bottom).toBeLessThan(rooms.words[4]);
  });

  it("is larger on a tablet than on a phone", () => {
    const phone = edges({ menu: 0.08, controls: 0.78, words: words(0.55) }, 0.46);
    const tablet = edges({ menu: 0.06, controls: 0.88, words: words(0.7) }, 0.75);
    expect(tablet.scale).toBeGreaterThan(phone.scale);
  });

  it("never jumps between two stops", () => {
    const rooms = { menu: 0.1, controls: 0.7, words: [0.4, 0.35, 0.45, 0.33, 0.3, 0.4, 0.42, 0.36, 0.41] };
    for (let progress = 0; progress < 9; progress += 0.01) {
      const a = uprightFraming(progress, rooms, 0.56);
      const b = uprightFraming(progress + 0.01, rooms, 0.56);
      expect(Math.abs(a.scale - b.scale)).toBeLessThan(0.05);
      expect(Math.abs(a.y - b.y)).toBeLessThan(0.05);
    }
  });
});
