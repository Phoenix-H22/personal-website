import type { CanonicalProjectSlug } from "@/lib/portfolio/projects/canonical-projects";
import {
  ORBIT_DOMAINS,
  ORBIT_SYSTEMS,
  ORBIT_TIER_RADII,
  systemTier,
} from "@/lib/portfolio/projects/orbit-systems";

/**
 * Positions on the map. Every node sits in its primary domain's sector, on the
 * ring of its tier. Coordinates use a 0 to 100 square with the centre at
 * (50, 50). Angles follow SVG: 0 points right and 90 points down, so sectors
 * start at the top with -90.
 */

const SECTOR_COUNT = ORBIT_DOMAINS.length;
const SECTOR_STEP = 360 / SECTOR_COUNT;

/** Radius at which spokes begin, just outside the core disc. */
export const CORE_SPOKE_RADIUS = 16;
/** Radius of the dashed outer ring the sector lines reach. */
export const RIM_RADIUS = 47.5;
/** Radius at which rim labels are anchored. */
export const RIM_LABEL_RADIUS = 49.5;

interface Placement {
  /** Inside the 45 degree sector of the project's first domain. */
  angleDeg: number;
  /** Which side of the mark the thumbnail hangs on. Default: above. */
  thumb?: "below";
}

/**
 * Chosen by a search so that marks, thumbnails, sector names and the centre
 * never overlap at any map size. `projects-orbit.test.ts` checks it, so a new
 * project needs a free angle here.
 */
const PLACEMENTS: Record<CanonicalProjectSlug, Placement> = {
  "warqah-store": { angleDeg: -86.5 },
  tawfir: { angleDeg: -47 },
  "autopay-eg": { angleDeg: -11.7, thumb: "below" },
  cashly: { angleDeg: -42.1 },
  pinoyaid: { angleDeg: -5.8 },
  "smart-lockers-platform": { angleDeg: 12.9, thumb: "below" },
  "chocolate-smart-vending": { angleDeg: 43, thumb: "below" },
  "sim-express": { angleDeg: 33, thumb: "below" },
  "wasfaty-smart-vending": { angleDeg: 81.2 },
  nabd: { angleDeg: 107.1, thumb: "below" },
  "your-obour-guide": { angleDeg: 160.7 },
  "atlas-med": { angleDeg: 137 },
  "alzahaby-loyalty-app": { angleDeg: 166.3 },
  "pdf-extractor": { angleDeg: 188.8 },
  "smart-analyst": { angleDeg: 223.5 },
  "riders-shopify-wordpress": { angleDeg: 240.5, thumb: "below" },
};

export interface NodeGeometry {
  x: number;
  y: number;
  angleDeg: number;
  radius: number;
  thumb: "above" | "below";
}

export interface Point {
  x: number;
  y: number;
}

export interface RimAnchor extends Point {
  key: string;
  short: string;
  /** Side names start at the edge of the map, so they never leave the page. */
  align: "start" | "center" | "end";
}

export interface ScanTarget {
  slug: string;
  /** Clockwise-from-top angle the sweep must reach to point at this node. */
  conic: number;
}

/**
 * Round to 4 decimals. `Math.cos`/`Math.sin` are not bit-identical across the
 * Node server runtime and the browser, so rounding the shared coordinates keeps
 * server-rendered SVG and CSS variables from tripping a hydration mismatch.
 */
function round(value: number): number {
  return Math.round(value * 1e4) / 1e4;
}

function pointAt(angleDeg: number, radius: number): Point {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: round(50 + radius * Math.cos(rad)), y: round(50 + radius * Math.sin(rad)) };
}

/** Node coordinates keyed by slug, computed once at module load. */
export const ORBIT_NODE_GEOMETRY: Record<string, NodeGeometry> = Object.fromEntries(
  ORBIT_SYSTEMS.map((system) => {
    const { angleDeg, thumb = "above" } = PLACEMENTS[system.slug];
    const radius = ORBIT_TIER_RADII[systemTier(system)];
    return [system.slug, { ...pointAt(angleDeg, radius), angleDeg, radius, thumb }];
  }),
);

/** Endpoints of the eight sector divider lines, at the outer ring. */
export const ORBIT_SECTOR_LINES: readonly Point[] = ORBIT_DOMAINS.map((_, sector) =>
  pointAt(-90 + sector * SECTOR_STEP, RIM_RADIUS),
);

function rimAlign(x: number): RimAnchor["align"] {
  if (x < 10) return "start";
  return x > 90 ? "end" : "center";
}

/** Rim label anchors at each sector's midpoint. */
export const ORBIT_RIM_ANCHORS: readonly RimAnchor[] = ORBIT_DOMAINS.map(
  (domain, sector) => {
    const point = pointAt(-90 + (sector + 0.5) * SECTOR_STEP, RIM_LABEL_RADIUS);
    return { ...point, key: domain.key, short: domain.short, align: rimAlign(point.x) };
  },
);

/** Inner endpoint of a node's spoke, on the core disc edge. */
export function spokeInnerPoint(slug: string): Point {
  return pointAt(ORBIT_NODE_GEOMETRY[slug].angleDeg, CORE_SPOKE_RADIUS);
}

/** Clockwise-from-top angle the sweep points to when locked on a node. */
export function conicAngle(slug: string): number {
  const deg = ORBIT_NODE_GEOMETRY[slug].angleDeg;
  return (((deg + 90) % 360) + 360) % 360;
}

/** Nodes ordered by sweep angle, the order in which the beam reaches them. */
export function scanOrder(slugs: readonly string[]): ScanTarget[] {
  return slugs
    .map((slug) => ({ slug, conic: conicAngle(slug) }))
    .sort((a, b) => a.conic - b.conic);
}
