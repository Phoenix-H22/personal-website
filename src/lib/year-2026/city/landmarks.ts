import {
  BoxGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  Shape,
  TubeGeometry,
  Vector3,
  type Material,
  type Object3D,
  type Texture,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { APPS, CHANNELS } from "@/content/year-2026";
import { buildingMesh } from "@/lib/year-2026/city/buildings";
import { streamMaterial, type SharedUniforms } from "@/lib/year-2026/city/materials";
import { AMBER, BLUE, CYAN, GREEN, dark, light, plate, ring, roundedRect } from "@/lib/year-2026/city/shapes";
import { SITE } from "@/lib/year-2026/city/plan";
import { phoneZ } from "@/lib/year-2026/city/live";
import { floatingLabel, sign } from "@/lib/year-2026/city/signs";
import type { CanonicalProjectSlug } from "@/lib/portfolio/projects/canonical-projects";
import { smooth } from "@/lib/year-2026/random";

/** Something in the city that answers to a click. */
export interface Spot {
  object: Object3D;
  /** What a mouse over it says. `instance` is the window or door under the mouse. */
  label: string | ((instance: number) => string);
  /** How far away it still answers, when that is further than usual. */
  reach?: number;
  /** The project page it opens. */
  slug?: CanonicalProjectSlug;
  /** Or what it does. `instance` is the door that was hit. */
  act?: (instance: number, time: number) => void;
}

export interface Landmark {
  group: Group;
  spots?: readonly Spot[];
  /** `local` is how far the visitor is through this landmark's own section, below 0 before it starts. */
  update?: (local: number, time: number, eye: Vector3) => void;
  /** Names that fade before they reach the words or the controls. Their strength is in `userData.strength`. */
  fading?: readonly Mesh<PlaneGeometry, MeshBasicMaterial>[];
  /** The same as a click on it, for a button in the text. */
  tryIt?: (local: number, time: number) => void;
}

// ---- Four apps, each as tall as a tower ----------------------------------------

const PHONE = { height: 31, width: 31 * (9 / 19.5), depth: 1.6, corner: 1.7 };
const PHONE_LIGHTS = [CYAN, GREEN, BLUE, AMBER];

export function phones(screens: readonly Texture[], family: string): Landmark {
  const group = new Group();
  const body = new ExtrudeGeometry(
    roundedRect(new Shape(), PHONE.width + 1.1, PHONE.height + 1.1, PHONE.corner + 0.5),
    { depth: PHONE.depth, bevelEnabled: true, bevelSize: 0.22, bevelThickness: 0.22, curveSegments: 10 },
  );
  const screen = plate(PHONE.width, PHONE.height, PHONE.corner);
  const rim = ring(PHONE.width + 0.95, PHONE.height + 0.95, PHONE.corner + 0.45, 0.16);
  const metal = dark(0x1b2636);

  const units = APPS.map(({ name }, index) => {
    const side = index % 2 === 0 ? -1 : 1;
    const phone = new Group();
    phone.position.set(side * 21, 0, phoneZ(index));
    phone.rotation.y = -side * 0.52;

    const tower = new Group();
    tower.position.y = PHONE.height / 2 + 3.2;
    const shell = new Mesh(body, metal);
    shell.position.z = -PHONE.depth;
    const picture = new Mesh(screen, new MeshBasicMaterial({ map: screens[index] }));
    picture.position.z = 0.3;
    const glow = new Mesh(rim, light(PHONE_LIGHTS[index], 2.2));
    glow.position.z = 0.32;
    tower.add(shell, picture, glow);

    const plinth = new Mesh(new BoxGeometry(PHONE.width + 5, 2.2, 6), dark());
    plinth.position.set(0, 1.1, -0.6);
    const strip = new Mesh(new BoxGeometry(PHONE.width + 5.1, 0.24, 6.1), light(PHONE_LIGHTS[index], 2));
    strip.position.set(0, 2.2, -0.6);
    const title = sign(name, PHONE_LIGHTS[index], family, { framed: false, height: 3.5 });
    title.position.set(0, PHONE.height + 6.6, 0);
    phone.add(tower, plinth, strip, title);
    group.add(phone);
    return { tower, picture, title, phone };
  });

  return {
    group,
    spots: units.map(({ tower }, index) => ({
      object: tower,
      label: `Open ${APPS[index].name}`,
      slug: APPS[index].slug,
    })),
    update: (_, time, eye) => {
      units.forEach(({ tower, picture, title, phone }, index) => {
        // A name lights up once no other phone stands in front of it.
        title.material.opacity = 1 - smooth(74, 92, phone.position.distanceTo(eye));
        tower.position.y = PHONE.height / 2 + 3.4 + Math.sin(time * 0.7 + index * 1.6) * 0.35;
        picture.material.color.setScalar(0.82 + Math.sin(time * 1.3 + index) * 0.03);
      });
    },
  };
}

// ---- Seven streams of messages into one tower ------------------------------------

const CHANNEL_COLORS = ["#25e06f", "#ff5aa5", "#5b9bff", "#4cc9ff", "#5b9bff", "#ff5aa5", "#7df5ee"];

type Offset = readonly [x: number, y: number, z: number];
interface ChannelPath {
  /** From the far end to the tower, measured from the foot of the tower. */
  points: readonly Offset[];
  label: Offset;
}

/**
 * The directions the streams come from, in half turns: the four kinds of
 * messages on the right, the three kinds of comments on the left. The gap in
 * between is what the tower hides from the camera.
 */
const CHANNEL_ANGLES = [-0.1, 0.03, 0.15, 0.27, 0.64, 0.81, 0.98];

function channelAcrossCity(index: number, height: number): ChannelPath {
  const angle = CHANNEL_ANGLES[index] * Math.PI;
  const at = (reach: number, y: number): Offset => [
    Math.cos(angle) * reach,
    y,
    -Math.sin(angle) * reach * 0.85,
  ];
  const lift = [0, 9, 2, 13, 14, 7, 0][index];
  return {
    points: [at(118, 9), at(76, 31 + lift), at(32, 40 + lift * 0.5), at(5, height + 1)],
    label: at(58, 41 + lift),
  };
}

/** A narrow screen has no room beside the tower, so the names stack up along it. */
function channelBesideTower(index: number): ChannelPath {
  const isMessage = index < 4;
  const side = isMessage ? 1 : -1;
  const level = 44 - (isMessage ? index : index - 4 + 0.5) * 10;
  return {
    points: [
      [side * 95, 8, -30],
      [side * 44, level + 6, -8],
      [side * 20, level, 0],
      [side * 6, level, 0],
    ],
    label: [side * 22, level + 4.7, 3],
  };
}

/** The storeys of the inbox tower, each narrower than the one below. */
const TIERS = [
  { width: 19, depth: 17, height: 15 },
  { width: 16.4, depth: 14.6, height: 14 },
  { width: 13.6, depth: 12, height: 12.5 },
  { width: 10.8, depth: 9.4, height: 10.5 },
];

export function inbox(shared: SharedUniforms, family: string, upright: boolean, facades: Material): Landmark {
  const group = new Group();
  const { x, z } = SITE.inbox;
  const height = TIERS.reduce((sum, tier) => sum + tier.height, 0);

  const belts: { y: number; width: number; depth: number }[] = [];
  let base = 0;
  const storeys = TIERS.map((tier, index) => {
    const steps = 3;
    for (let step = index ? 0 : 1; step < steps; step += 1) {
      belts.push({ ...tier, y: base + (tier.height * step) / steps + 0.1 });
    }
    // Seeds above two thirds give glass from edge to edge.
    const storey = { ...tier, x, z, base, seed: [0.147, 0.095, 0.2, 0.147][index] };
    base += tier.height;
    return storey;
  });
  belts.push({ ...TIERS[TIERS.length - 1], y: height });
  group.add(buildingMesh(storeys, facades));
  const rings = belts.map(({ y, width, depth }) => {
    const band = new Mesh(
      mergeGeometries([
        new BoxGeometry(width + 0.7, 0.26, 0.26).translate(0, 0, depth / 2 + 0.2),
        new BoxGeometry(width + 0.7, 0.26, 0.26).translate(0, 0, -depth / 2 - 0.2),
        new BoxGeometry(0.26, 0.26, depth + 0.7).translate(width / 2 + 0.2, 0, 0),
        new BoxGeometry(0.26, 0.26, depth + 0.7).translate(-width / 2 - 0.2, 0, 0),
      ]),
      light(CYAN, 1.2),
    );
    band.position.set(x, y, z);
    group.add(band);
    return band;
  });
  // A lit hall on the square, under a wide roof.
  const steel = dark(0x121e2b);
  const plinth = new Mesh(
    mergeGeometries([
      new BoxGeometry(27, 0.7, 25).translate(0, 0.35, 0),
      new BoxGeometry(23.6, 0.6, 21.6).translate(0, 5.6, 0),
    ]),
    steel,
  );
  const hall = new Mesh(new BoxGeometry(20, 4.7, 18).translate(0, 3, 0), light("#ffd9a0", 0.62));
  const columns = new Mesh(
    mergeGeometries(
      Array.from({ length: 7 }, (_, index) => -10.5 + index * 3.5).flatMap((at) => [
        new BoxGeometry(0.4, 5, 0.5).translate(at, 3, 9.2),
        new BoxGeometry(0.4, 5, 0.5).translate(at, 3, -9.2),
        new BoxGeometry(0.5, 5, 0.4).translate(10.2, 3, at * 0.86),
        new BoxGeometry(0.5, 5, 0.4).translate(-10.2, 3, at * 0.86),
      ]),
    ),
    steel,
  );
  for (const part of [plinth, hall, columns]) part.position.set(x, 0, z);
  const lamp = new Mesh(new CylinderGeometry(2.6, 4.2, 3.4, 4).rotateY(Math.PI / 4), light("#c9fff7", 1.5));
  lamp.position.set(x, height + 1.7, z);
  group.add(plinth, hall, columns);
  const name = floatingLabel("One inbox", "#ffffff", family, 6.5);
  name.material.color.setScalar(0.98);
  name.position.set(x, height + 10, z);
  group.add(lamp, name);

  const labels = CHANNELS.map((channel, index) => {
    const { points, label: spot } = upright
      ? channelBesideTower(index)
      : channelAcrossCity(index, height);
    const curve = new CatmullRomCurve3(points.map(([dx, y, dz]) => new Vector3(x + dx, y, z + dz)));
    const color = new Color(CHANNEL_COLORS[index]);
    group.add(
      new Mesh(new TubeGeometry(curve, 70, 0.5, 6), streamMaterial(shared, color, index * 0.37)),
    );
    const label = floatingLabel(channel, CHANNEL_COLORS[index], family, upright ? 5.3 : 5.6, true);
    label.renderOrder = 2;
    label.position.set(x + spot[0], spot[1], z + spot[2]);
    group.add(label);
    return label;
  });

  return {
    group,
    update: (local, time, eye) => {
      // A label that comes too close would cover the screen.
      labels.forEach((label) => {
        // From the section before, phones and roofs would cut the names in half.
        label.material.depthTest = local < -0.05;
        label.material.opacity = smooth(34, 62, label.position.distanceTo(eye)) * smooth(-0.25, 0, local);
      });
      rings.forEach((band, level) => {
        const pulse = Math.max(0, Math.sin(time * 2.6 - level * 0.55)) ** 6;
        band.material.color.set(CYAN).multiplyScalar(0.55 + pulse * 2.6);
      });
    },
  };
}

export function prepareScreen(texture: Texture, anisotropy: number): Texture {
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}
