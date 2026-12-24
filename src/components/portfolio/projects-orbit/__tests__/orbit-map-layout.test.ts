import { describe, expect, it } from "vitest";

import {
  ORBIT_NODE_GEOMETRY,
  ORBIT_RIM_ANCHORS,
} from "@/lib/portfolio/projects/orbit-geometry";
import { ORBIT_DOMAINS, ORBIT_SYSTEMS } from "@/lib/portfolio/projects/orbit-systems";

/** Sizes in px, as set in projects-orbit.module.scss. */
const LAYOUTS = [
  { name: "desktop", map: 672, node: 43.2, thumb: 48, beam: 30.4 },
  { name: "tablet", map: 512, node: 43.2, thumb: 38.4, beam: 21.6 },
  { name: "large phone", map: 446, node: 33.6, thumb: 38.4, beam: 14.4 },
  { name: "phone", map: 324, node: 28, thumb: 0, beam: 0 },
];
/** The centre disc is 31% of the map wide. */
const CORE_RADIUS = 0.155;
const LABEL_CHAR_WIDTH = 7.7;
const LABEL_HEIGHT = 16;
/** Without a thumbnail the number hangs this far out of the mark's box. */
const NUMBER_OVERHANG = 6;

type Layout = (typeof LAYOUTS)[number];
interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function nodeBoxes(slug: string, { map, node, thumb, beam }: Layout): Box[] {
  const geometry = ORBIT_NODE_GEOMETRY[slug];
  const x = (geometry.x * map) / 100;
  const y = (geometry.y * map) / 100;
  const half = node / 2;
  const mark = { left: x - half, top: y - half, right: x + half, bottom: y + half };
  if (thumb === 0) return [{ ...mark, bottom: mark.bottom + NUMBER_OVERHANG }];

  // 2px padding and a 1px border around a 16:9 picture.
  const height = ((thumb - 6) * 9) / 16 + 6;
  const near = node * 0.04 + beam;
  const top = geometry.thumb === "below" ? y + near : y - near - height;
  const left = x - thumb / 2;
  return [mark, { left, top, right: left + thumb, bottom: top + height }];
}

function labelBoxes({ map }: Layout): Box[] {
  return ORBIT_RIM_ANCHORS.map(({ x, y, short, align }) => {
    const width = short.length * LABEL_CHAR_WIDTH;
    const left = { start: 0, center: (x * map) / 100 - width / 2, end: map - width }[align];
    const top = (y * map) / 100 - LABEL_HEIGHT / 2;
    return { left, top, right: left + width, bottom: top + LABEL_HEIGHT };
  });
}

function overlap(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

function touchesCore(box: Box, { map }: Layout): boolean {
  const centre = map / 2;
  const dx = Math.max(box.left, Math.min(centre, box.right)) - centre;
  const dy = Math.max(box.top, Math.min(centre, box.bottom)) - centre;
  return Math.hypot(dx, dy) < CORE_RADIUS * map;
}

describe("map layout", () => {
  it.each(LAYOUTS)("keeps all projects apart on $name", (layout) => {
    const nodes = ORBIT_SYSTEMS.map(({ slug }) => ({
      slug,
      boxes: nodeBoxes(slug, layout),
    }));
    const labels = labelBoxes(layout);
    const problems: string[] = [];

    nodes.forEach(({ slug, boxes }, index) => {
      for (const other of nodes.slice(index + 1)) {
        if (boxes.some((a) => other.boxes.some((b) => overlap(a, b)))) {
          problems.push(`${slug} covers ${other.slug}`);
        }
      }
      if (boxes.some((box) => labels.some((label) => overlap(box, label)))) {
        problems.push(`${slug} covers a field name`);
      }
      if (boxes.some((box) => touchesCore(box, layout))) {
        problems.push(`${slug} covers the centre`);
      }
    });

    expect(problems).toEqual([]);
  });

  it("puts every project in the sector of its first field", () => {
    for (const { slug, domains } of ORBIT_SYSTEMS) {
      const fromTop = (ORBIT_NODE_GEOMETRY[slug].angleDeg + 90 + 360) % 360;
      expect(ORBIT_DOMAINS[Math.floor(fromTop / 45)].key, slug).toBe(domains[0]);
    }
  });
});
