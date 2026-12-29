import {
  BoxGeometry,
  BufferGeometry,
  Color,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Path,
  Shape,
  ShapeGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const CYAN = "#5ff2e0";
export const AMBER = "#ffc15e";
export const PINK = "#ff7ab8";
export const BLUE = "#7fb0ff";
export const GREEN = "#4df08c";

export const dark = (color = 0x101a28) => new MeshLambertMaterial({ color });
export const light = (color: string | number, strength = 1) =>
  new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength) });

export function roundedRect<T extends Path>(path: T, width: number, height: number, radius: number): T {
  const x = width / 2;
  const y = height / 2;
  path.moveTo(-x + radius, -y);
  path.lineTo(x - radius, -y);
  path.quadraticCurveTo(x, -y, x, -y + radius);
  path.lineTo(x, y - radius);
  path.quadraticCurveTo(x, y, x - radius, y);
  path.lineTo(-x + radius, y);
  path.quadraticCurveTo(-x, y, -x, y - radius);
  path.lineTo(-x, -y + radius);
  path.quadraticCurveTo(-x, -y, -x + radius, -y);
  return path;
}

export function plate(width: number, height: number, radius: number) {
  const geometry = new ShapeGeometry(roundedRect(new Shape(), width, height, radius), 10);
  const position = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  for (let index = 0; index < position.count; index += 1) {
    uv.setXY(index, position.getX(index) / width + 0.5, position.getY(index) / height + 0.5);
  }
  return geometry;
}

export function ring(width: number, height: number, radius: number, thickness: number) {
  const shape = roundedRect(new Shape(), width + thickness * 2, height + thickness * 2, radius + thickness);
  shape.holes.push(roundedRect(new Path(), width, height, radius));
  return new ShapeGeometry(shape, 10);
}

/** A post of four legs with crossed bars between them, like a crane. */
export function lattice(length: number, size: number): BufferGeometry {
  const half = size / 2;
  const legs = [-half, half].flatMap((x) =>
    [-half, half].map((z) => new BoxGeometry(0.26, length, 0.26).translate(x, length / 2, z)),
  );
  const steps = Math.max(2, Math.round(length / (size * 1.15)));
  const step = length / steps;
  const slope = Math.atan2(step, size);
  const bar = Math.hypot(step, size);
  const bars = Array.from({ length: steps }, (_, index) => {
    const y = (index + 0.5) * step;
    const turn = index % 2 ? slope : -slope;
    return [-half, half].flatMap((side) => [
      new BoxGeometry(bar, 0.14, 0.14).rotateZ(turn).translate(0, y, side),
      new BoxGeometry(0.14, 0.14, bar).rotateX(turn).translate(side, y, 0),
    ]);
  }).flat();
  return mergeGeometries([...legs, ...bars]);
}
