import {
  BufferGeometry,
  Color,
  Curve,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  BoxGeometry,
  ShapePath,
  TubeGeometry,
  Vector3,
  type Shape,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { digitMaterial, solidMaterial, type SharedUniforms } from "@/lib/year-2026/city/materials";
import { DIGITS, digitLayout, type Digit } from "@/lib/year-2026/city/plan";
import { lattice } from "@/lib/year-2026/city/shapes";
import { clamp01 } from "@/lib/year-2026/random";

const DEPTH = 14;

/** Outlines of Geist ExtraBold, the typeface of the site, 100 units tall. */
const OUTLINES: Record<Digit, string> = {
  "2": "M0 0Q0 13.3 3.4 22.8Q6.8 32.3 14.3 39.5Q21.8 46.7 33.8 52.9Q40.5 56.4 44.3 59Q48.2 61.5 49.8 64Q51.4 66.5 51.4 69.8Q51.4 72.9 50 75.3Q48.6 77.6 46 79Q43.4 80.4 39.4 80.4Q32.9 80.4 29.2 76.3Q25.4 72.3 24.5 64.6L0 66Q1.2 82 11.5 91Q21.7 100 39.2 100Q50.8 100 59 96.3Q67.2 92.5 71.6 85.8Q75.9 79 75.9 70.1Q75.9 62.4 73.3 57.2Q70.7 52 65.1 47.7Q59.6 43.4 50.6 38.6Q39.3 32.5 34.1 27.8Q28.8 23.1 28.4 19.6H75.9V0Z",
  "0": "M41.8 0Q28.9 0 19.5 6Q10.1 12 5 23.2Q0 34.4 0 49.9Q0 65.3 5.1 76.6Q10.2 87.8 19.5 93.9Q28.9 100 41.8 100Q54.7 100 64 93.9Q73.3 87.8 78.3 76.6Q83.4 65.4 83.4 49.9Q83.4 34.5 78.4 23.3Q73.4 12.1 64 6.1Q54.7 0 41.8 0ZM41.8 19.2Q50.3 19.2 54.8 26.8Q59.3 34.4 59.3 49.9Q59.3 60.2 57.3 67.1Q55.3 73.9 51.4 77.4Q47.5 80.8 41.8 80.8Q36 80.8 32.1 77.4Q28.1 73.9 26.1 67.1Q24.1 60.2 24.1 49.9Q24.1 34.4 28.6 26.8Q33.2 19.2 41.8 19.2Z",
  "6": "M38.4 0Q25.6 0 17 5.4Q8.5 10.7 4.2 20.8Q0 30.8 0 44.9Q0 56.9 2.6 67Q5.2 77.1 10.3 84.5Q15.5 91.8 23.3 95.9Q31.1 100 41.4 100Q55.7 100 64.3 93.1Q72.9 86.2 75.5 74.1L54.3 72.6Q52.7 76.8 49.8 79Q47 81.2 41.3 81.2Q32.7 81.2 27.7 73.7Q22.8 66.2 22.2 50.1L19.2 50.7Q20.6 54.2 23.7 57.4Q26.8 60.5 31.7 62.5Q36.6 64.4 43.3 64.4Q53.2 64.4 60.6 60.6Q67.9 56.8 72 49.8Q76 42.8 76 33.5Q76 22.8 71.2 15.3Q66.5 7.8 58.1 3.9Q49.6 0 38.4 0ZM38.1 18Q44.7 18 48.8 22.2Q52.9 26.3 52.9 33.3Q52.9 37.9 51.1 41.3Q49.2 44.8 46.1 46.7Q42.9 48.6 38.5 48.6Q34 48.6 30.6 46.7Q27.1 44.8 25.2 41.3Q23.2 37.9 23.2 33.3Q23.2 28.8 25.1 25.3Q26.9 21.9 30.3 19.9Q33.7 18 38.1 18Z",
  "7": "M19.7 0Q19.7 15.5 23.5 29.7Q27.3 43.9 34.2 56.5Q41.1 69.2 50.2 79.9H0V100H74.8V81.2Q65 70.3 58.2 58.4Q51.4 46.5 47.9 32.3Q44.5 18 44.5 0Z",
};

function shapeOf(digit: Digit, scale: number): Shape {
  const path = new ShapePath();
  let x = 0;
  let y = 0;
  for (const [, command, list] of OUTLINES[digit].matchAll(/([MLHVQZ])([^MLHVQZ]*)/g)) {
    const values = (list.match(/-?[\d.]+/g) ?? []).map((value) => Number(value) * scale);
    if (command === "H") [x] = values;
    else if (command === "V") [y] = values;
    else if (command !== "Z") [x, y] = values.slice(-2);
    if (command === "M") path.moveTo(x, y);
    else if (command === "Q") path.quadraticCurveTo(values[0], values[1], x, y);
    else if (command !== "Z") path.lineTo(x, y);
  }
  return path.toShapes()[0];
}

/** Follows the corners of an outline, for the neon tube on its edge. */
class Outline extends Curve<Vector3> {
  constructor(private readonly corners: readonly Vector3[]) {
    super();
  }

  getPoint(t: number, target = new Vector3()): Vector3 {
    const at = t * this.corners.length;
    const index = Math.floor(at) % this.corners.length;
    const next = this.corners[(index + 1) % this.corners.length];
    return target.lerpVectors(this.corners[index], next, at - Math.floor(at));
  }
}

function neonEdge(shape: Shape, z: number, radius: number): BufferGeometry {
  const { shape: outer, holes } = shape.extractPoints(8);
  const tubes = [outer, ...holes].map((points) => {
    const corners = points
      .map(({ x, y }) => new Vector3(x, y, z))
      .filter((point, index, all) => point.distanceTo(all[(index + 1) % all.length]) > 0.01);
    return new TubeGeometry(new Outline(corners), corners.length * 4, radius, 5, true);
  });
  return mergeGeometries(tubes);
}

export interface YearTowers {
  group: Group;
  update: (power: number) => void;
}

interface YearOptions {
  shared: SharedUniforms;
  year: "2026" | "2027";
  upright: boolean;
  /** Colour of the neon edge. */
  neon: Color;
  neonWidth: number;
  /** An unfinished year has dark floors, and cranes on its roofs. */
  finished: boolean;
}

/** Four towers in the shape of a year, tall enough to fly through. */
export function yearTowers({ shared, year, upright, neon, neonWidth, finished }: YearOptions): YearTowers {
  const group = new Group();
  const { x: siteX, z: siteZ, base, height } = DIGITS[year][upright ? "upright" : "wide"];
  group.position.set(siteX, base, siteZ);

  const edges = digitLayout(year, upright).map(({ digit, x, y }, index) => {
    const shape = shapeOf(digit, height / 100);
    const body = new ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: false, curveSegments: 8 });
    body.translate(0, 0, -DEPTH / 2);
    const count = body.getAttribute("position").count;
    body.setAttribute("aOrder", new Float32BufferAttribute(new Float32Array(count).fill(index), 1));
    const tower = new Mesh(body, digitMaterial(shared, { height, finished }));
    const material = new MeshBasicMaterial({ color: 0x000000 });
    const edge = new Mesh(neonEdge(shape, DEPTH / 2, neonWidth), material);
    const digitGroup = new Group();
    digitGroup.position.set(x, y, 0);
    digitGroup.add(tower, edge);
    if (!finished && index % 3 === 0) digitGroup.add(crane(shared, height));
    group.add(digitGroup);
    return material;
  });
  if (!finished) group.add(deck(shared, digitLayout(year, upright), base));

  return {
    group,
    update: (power) => {
      edges.forEach((material, index) => {
        const on = clamp01((power - 0.12 - index * 0.13) / 0.16);
        // A neon tube stutters before it holds.
        const stutter = on > 0 && on < 1 ? (Math.sin(on * 31) > -0.2 ? 0.9 : 0.12) : on;
        material.color.copy(neon).multiplyScalar(stutter);
      });
    },
  };
}

/** The platform the unfinished year stands on, on legs that reach the ground. */
function deck(shared: SharedUniforms, digits: readonly { x: number; width: number }[], base: number): Mesh {
  const from = Math.min(...digits.map(({ x }) => x)) - 7;
  const to = Math.max(...digits.map(({ x, width }) => x + width)) + 7;
  const legs = Array.from({ length: 6 }, (_, index) => {
    const x = from + 5 + ((to - from - 10) * index) / 5;
    return lattice(base - 3, 3.4).translate(x, 3 - base, 0);
  });
  return new Mesh(
    mergeGeometries([
      new BoxGeometry(to - from, 1.6, DEPTH + 8).translate((from + to) / 2, -0.85, 0).toNonIndexed(),
      new BoxGeometry(to - from - 4, 1.6, DEPTH + 2).translate((from + to) / 2, -2.3, 0).toNonIndexed(),
      ...legs.map((leg) => leg.toNonIndexed()),
    ]),
    solidMaterial(shared, 0x1d1518),
  );
}

function crane(shared: SharedUniforms, height: number): Mesh {
  const mast = lattice(36, 1.7).translate(18, height, 0);
  const jib = lattice(48, 1.5).rotateZ(-Math.PI / 2).translate(4, height + 32, 0);
  const ropes = [
    new BoxGeometry(0.22, 16, 0.22).translate(44, height + 23.4, 0),
    new BoxGeometry(33, 0.2, 0.2).rotateZ(-0.12).translate(34.5, height + 34.2, 0),
    new BoxGeometry(14.4, 0.2, 0.2).rotateZ(0.28).translate(11, height + 34.1, 0),
    new BoxGeometry(3, 2.4, 2.2).translate(5.5, height + 30.6, 0),
    new BoxGeometry(2.2, 2.4, 2.2).translate(20, height + 30, 1),
  ];
  return new Mesh(mergeGeometries([mast, jib, ...ropes]), solidMaterial(shared, 0x1a1210));
}
