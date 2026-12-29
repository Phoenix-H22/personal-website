import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Euler,
  Float32BufferAttribute,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  type Material,
  type Texture,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { seededRandom } from "@/lib/year-2026/random";

/**
 * What the machines sell. Every item stands on the floor of its compartment:
 * its origin is the middle of its own base.
 */

/** One product in one compartment. */
export interface Placed {
  cell: number;
  mesh: InstancedMesh;
  index: number;
  local: Matrix4;
}

type Paint = (context: CanvasRenderingContext2D, width: number, height: number) => void;

export function painted(width: number, height: number, paint: Paint): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d")!, width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Gives every corner of a shape one colour, so many parts can share a material. */
function tinted(geometry: BufferGeometry, color: string, strength = 1): BufferGeometry {
  const { r, g, b } = new Color(color).multiplyScalar(strength);
  const count = geometry.getAttribute("position").count;
  const colors = Array.from({ length: count }, () => [r, g, b]).flat();
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return geometry.index ? geometry.toNonIndexed() : geometry;
}

const at = (x: number, y: number, z: number, turn = 0, scale = 1, tilt = 0) =>
  new Matrix4().compose(
    new Vector3(x, y, z),
    new Quaternion().setFromEuler(new Euler(tilt, turn, 0, "YXZ")),
    new Vector3(scale, scale, scale),
  );

/** Lets the lamp of the compartment light the goods, each in its own colours. */
function lampLit<T extends MeshLambertMaterial | MeshStandardMaterial>(material: T, warmth: Color): T {
  material.emissive = warmth;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      "#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;",
    );
  };
  return material;
}

function stock(geometry: BufferGeometry, material: Material, places: readonly { cell: number; local: Matrix4 }[]) {
  const mesh = new InstancedMesh(geometry, material, places.length);
  mesh.frustumCulled = false;
  return { mesh, placed: places.map((place, index): Placed => ({ ...place, mesh, index })) };
}

// ---- Roses -------------------------------------------------------------------------

/** Rings of petals from the bud outwards: how many, how wide, how tall, how far they curl. */
const PETALS = [
  { count: 3, radius: 0.2, height: 0.66, arc: 2.5, curl: 0, shade: 0.5 },
  { count: 4, radius: 0.36, height: 0.62, arc: 2, curl: 0.05, shade: 0.7 },
  { count: 5, radius: 0.52, height: 0.52, arc: 1.65, curl: 0.13, shade: 0.88 },
  { count: 6, radius: 0.66, height: 0.36, arc: 1.4, curl: 0.24, shade: 1.05 },
] as const;

function roseGeometry(segments: number): BufferGeometry {
  const petals = PETALS.flatMap(({ count, radius, height, arc, curl, shade }, layer) =>
    Array.from({ length: count }, (_, petal) => {
      const geometry = new PlaneGeometry(1, 1, segments, segments);
      const position = geometry.getAttribute("position");
      const colors: number[] = [];
      const middle = (petal / count) * Math.PI * 2 + layer * 0.9;
      for (let index = 0; index < position.count; index += 1) {
        const across = position.getX(index) * 2;
        const up = position.getY(index) + 0.5;
        const angle = middle + (across * arc) / 2;
        const out = radius * (0.25 + 0.75 * Math.sqrt(up)) + curl * up ** 4 + (across + 1) * 0.03;
        const lift = height * up - curl * 0.55 * up ** 5 - across ** 2 * 0.09 * up;
        position.setXYZ(index, Math.cos(angle) * out, lift, Math.sin(angle) * out);
        // Light catches the lip of a petal and never reaches its foot.
        const lit = shade * (0.22 + 0.78 * up ** 1.4) * (1 - 0.12 * across ** 2);
        colors.push(lit, lit, lit);
      }
      geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
      geometry.computeVertexNormals();
      return geometry.toNonIndexed();
    }),
  );
  return mergeGeometries(petals);
}

/** Paper, ribbon, leaves and small white flowers. The roses go on top. */
function wrapGeometry(): BufferGeometry {
  const paper = (radius: number, height: number, turn: number, color: string) => {
    const cone = new CylinderGeometry(radius, 0.42, height, 40, 5, true);
    const position = cone.getAttribute("position");
    for (let index = 0; index < position.count; index += 1) {
      const up = position.getY(index) / height + 0.5;
      const angle = Math.atan2(position.getZ(index), position.getX(index));
      const fold = Math.cos(angle * 5 + turn) * up ** 2;
      const scale = 1 + fold * 0.11;
      position.setX(index, position.getX(index) * scale);
      position.setZ(index, position.getZ(index) * scale);
      position.setY(index, up * height + fold * 0.42);
    }
    cone.computeVertexNormals();
    return tinted(cone, color);
  };
  const parts = [paper(1.95, 3.1, 0, "#e8bfc6"), paper(1.72, 3.35, 1.7, "#d98a9c")];
  // It stands in a vase, not on its point.
  parts.push(tinted(new CylinderGeometry(1.06, 0.84, 1, 28).translate(0, 0.5, 0), "#f4e9d8", 1.05));
  parts.push(tinted(new CylinderGeometry(1.1, 1.1, 0.1, 28).translate(0, 0.97, 0), "#e9b04a", 1.2));
  const ribbon = new TorusGeometry(0.86, 0.13, 8, 28).rotateX(Math.PI / 2).translate(0, 1.12, 0);
  parts.push(tinted(ribbon, "#e9b04a", 1.3));
  for (const side of [-1, 1]) {
    const bow = new TorusGeometry(0.34, 0.09, 6, 16).scale(1, 0.62, 1);
    parts.push(tinted(bow.rotateZ(side * 0.35).translate(side * 0.36, 1.16, 0.95), "#e9b04a", 1.3));
  }
  for (let index = 0; index < 11; index += 1) {
    const angle = (index / 11) * Math.PI * 2;
    const leaf = new PlaneGeometry(0.62, 1.5, 2, 4);
    const position = leaf.getAttribute("position");
    for (let corner = 0; corner < position.count; corner += 1) {
      const up = position.getY(corner) / 1.5 + 0.5;
      position.setX(corner, position.getX(corner) * Math.sin(Math.PI * Math.min(0.98, up + 0.12)));
      position.setZ(corner, up ** 2 * 0.5 - Math.abs(position.getX(corner)) * 0.35);
    }
    leaf.computeVertexNormals();
    leaf.rotateX(0.75).rotateY(angle).translate(Math.sin(angle) * 1.55, 3.05, Math.cos(angle) * 1.55);
    parts.push(tinted(leaf, index % 2 ? "#2f7a45" : "#3f9a58"));
  }
  const random = seededRandom(12);
  for (let index = 0; index < 34; index += 1) {
    const angle = random() * Math.PI * 2;
    const out = 1 + random() * 0.95;
    const bead = new IcosahedronGeometry(0.09 + random() * 0.05, 0);
    bead.translate(Math.cos(angle) * out, 4.15 - out * 0.42 + random() * 0.3, Math.sin(angle) * out);
    parts.push(tinted(bead, "#fff3e6", 1.05));
  }
  return mergeGeometries(parts.map((part) => (part.deleteAttribute("uv"), part)));
}

/** Where the roses sit in a bouquet: one on top, then two rings that lean out. */
const ROSES = [
  { count: 1, out: 0, up: 3.55, lean: 0 },
  { count: 5, out: 0.86, up: 3.3, lean: 0.42 },
  { count: 8, out: 1.56, up: 2.85, lean: 0.85 },
].flatMap(({ count, out, up, lean }) =>
  Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2 + out;
    const place = new Vector3(Math.cos(angle) * out, up, Math.sin(angle) * out);
    const axis = new Vector3(Math.sin(angle), 0, -Math.cos(angle));
    const turn = new Quaternion().setFromAxisAngle(axis, lean);
    return new Matrix4().compose(place, turn, new Vector3(1.12, 1.12, 1.12));
  }),
);

/** A bouquet fills its window and leans a little towards the street. */
const BOUQUET = at(0, 0.02, -0.2, 0, 1.08);

const ROSE_COLORS = ["#e0122f", "#ff8fb0", "#d9ac97", "#a04be0", "#ff6a4d", "#f0a3ba"];

export function bouquets(cells: readonly number[], light: boolean) {
  const wraps = stock(
    wrapGeometry(),
    lampLit(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }), new Color(0.75, 0.5, 0.36)),
    cells.map((cell) => ({ cell, local: BOUQUET })),
  );
  const roses = stock(
    roseGeometry(light ? 2 : 4),
    lampLit(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }), new Color(1.05, 0.72, 0.6)),
    cells.flatMap((cell) => ROSES.map((rose) => ({ cell, local: BOUQUET.clone().multiply(rose) }))),
  );
  roses.placed.forEach(({ index }) => {
    const color = ROSE_COLORS[Math.floor(index / ROSES.length) % ROSE_COLORS.length];
    roses.mesh.setColorAt(index, new Color(color).multiplyScalar(1.5));
  });
  return [wraps, roses];
}

// ---- Chocolate ---------------------------------------------------------------------

const GOLD = "#e8b559";

function giftPaper(): Texture {
  return painted(512, 256, (context, width, height) => {
    const shade = context.createLinearGradient(0, 0, width, height);
    shade.addColorStop(0, "#6a2fb0");
    shade.addColorStop(1, "#3c1470");
    context.fillStyle = shade;
    context.fillRect(0, 0, width, height);
    context.strokeStyle = GOLD;
    context.lineWidth = 9;
    context.strokeRect(12, 12, width - 24, height - 24);
    context.fillStyle = GOLD;
    const random = seededRandom(9);
    for (let star = 0; star < 26; star += 1) {
      const x = 40 + random() * (width - 80);
      const y = 40 + random() * (height - 80);
      const size = 5 + random() * 7;
      context.beginPath();
      for (let point = 0; point < 10; point += 1) {
        const angle = (point / 10) * Math.PI * 2;
        const reach = point % 2 ? size * 0.42 : size;
        context.lineTo(x + Math.sin(angle) * reach, y - Math.cos(angle) * reach);
      }
      context.fill();
    }
    // A gold band with a seal, as on a wrapped present.
    context.fillRect(width / 2 - 26, 0, 52, height);
    context.fillStyle = "#4a1c85";
    context.beginPath();
    context.arc(width / 2, height / 2, 52, 0, Math.PI * 2);
    context.fill();
    context.stroke();
  });
}

/** An open box that leans back and shows eight wrapped chocolates. */
function trayGeometry(): BufferGeometry {
  const parts = [
    tinted(new BoxGeometry(3.3, 2.1, 0.5), "#3c1470", 1.4),
    tinted(new BoxGeometry(3.42, 0.09, 0.62).translate(0, 1.06, 0), GOLD, 1.4),
    tinted(new BoxGeometry(3.42, 0.09, 0.62).translate(0, -1.06, 0), GOLD, 1.4),
    tinted(new BoxGeometry(0.09, 2.1, 0.62).translate(-1.68, 0, 0), GOLD, 1.4),
    tinted(new BoxGeometry(0.09, 2.1, 0.62).translate(1.68, 0, 0), GOLD, 1.4),
  ];
  for (let index = 0; index < 8; index += 1) {
    const x = ((index % 4) - 1.5) * 0.78;
    const y = (Math.floor(index / 4) - 0.5) * 0.92;
    const cream = (index + Math.floor(index / 4)) % 2 === 0;
    parts.push(
      tinted(new BoxGeometry(0.66, 0.76, 0.36).translate(x, y, 0.28), GOLD, 1.5),
      tinted(new BoxGeometry(0.54, 0.64, 0.12).translate(x, y, 0.44), cream ? "#d6b48c" : "#8d46dd", 1.05),
      tinted(new BoxGeometry(0.2, 0.2, 0.06).rotateZ(0.78).translate(x, y, 0.51), cream ? "#8d46dd" : GOLD, 1.3),
    );
  }
  return mergeGeometries(parts).rotateX(-0.42).translate(0, 1.12, 0);
}

export function chocolates(cells: readonly number[], environment: Texture) {
  const paper = giftPaper();
  const boxes = stock(
    new BoxGeometry(3, 1.18, 2.3).translate(0, 0.59, 0),
    new MeshStandardMaterial({
      map: paper,
      emissiveMap: paper,
      emissive: new Color(0.5, 0.42, 0.42),
      roughness: 0.34,
      metalness: 0.35,
      envMap: environment,
    }),
    cells.flatMap((cell, index) =>
      index % 2
        ? []
        : [
            { cell, local: at(0, 0, 0.2, 0.1) },
            { cell, local: at(0.1, 1.2, 0.1, -0.24, 0.82) },
          ],
    ),
  );
  const trays = stock(
    trayGeometry(),
    lampLit(
      new MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.4, envMap: environment }),
      new Color(0.6, 0.44, 0.34),
    ),
    cells.flatMap((cell, index) => (index % 2 ? [{ cell, local: at(0, 0, 0.6) }] : [])),
  );
  return [boxes, trays];
}

// ---- Medicine ----------------------------------------------------------------------

function medicinePack(): Texture {
  return painted(256, 320, (context, width, height) => {
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height * 0.62);
    context.fillStyle = "#b9c6c1";
    context.fillRect(28, 236, 150, 14);
    context.fillRect(28, 264, 104, 14);
    // White on the band takes the colour of the pack, the cross stays readable.
    context.fillStyle = "#6f7f79";
    context.fillRect(0, 196, width, 10);
    context.fillStyle = "#0b8a55";
    context.fillRect(104, 44, 48, 128);
    context.fillRect(64, 84, 128, 48);
  });
}

function bottleGeometry(): BufferGeometry {
  return mergeGeometries([
    tinted(new CylinderGeometry(0.62, 0.62, 1.55, 20).translate(0, 0.78, 0), "#d9781c", 1.35),
    tinted(new CylinderGeometry(0.635, 0.635, 0.8, 20, 1, true).translate(0, 0.76, 0), "#ffffff", 1.2),
    tinted(new CylinderGeometry(0.645, 0.645, 0.16, 20, 1, true).translate(0, 1.02, 0), "#19b36d", 1.2),
    tinted(new CylinderGeometry(0.66, 0.66, 0.46, 20).translate(0, 1.8, 0), "#ffffff", 1.35),
  ]);
}

export function medicines(cells: readonly number[], environment: Texture) {
  const print = medicinePack();
  const packs = stock(
    new BoxGeometry(1.5, 2.2, 0.8).translate(0, 1.1, 0),
    new MeshStandardMaterial({
      map: print,
      emissiveMap: print,
      emissive: new Color(0.1, 0.12, 0.11),
      roughness: 0.5,
      envMap: environment,
    }),
    cells.flatMap((cell, index) =>
      index % 3 === 1
        ? [{ cell, local: at(-0.86, 0, 0.7, 0.16) }]
        : [
            { cell, local: at(-0.82, 0, 0.5, 0.12) },
            { cell, local: at(0.82, 0, 0.7, -0.14) },
          ],
    ),
  );
  const colors = ["#dfe8e4", "#a8dcc0", "#b4cbea", "#ecd0a8"];
  packs.placed.forEach(({ index }) => packs.mesh.setColorAt(index, new Color(colors[(index * 3) % 4])));
  const bottles = stock(
    bottleGeometry(),
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.25, envMap: environment }),
    cells.flatMap((cell, index) => (index % 3 === 1 ? [{ cell, local: at(0.8, 0, 0.8, 0, 1.12) }] : [])),
  );
  return [packs, bottles];
}

// ---- Parcels -----------------------------------------------------------------------

export function parcels(cells: readonly number[]) {
  const card = painted(256, 192, (context, width, height) => {
    context.fillStyle = "#c98f4f";
    context.fillRect(0, 0, width, height);
    context.fillStyle = "rgba(90, 52, 16, 0.25)";
    for (let y = 0; y < height; y += 9) context.fillRect(0, y, width, 2);
    context.fillStyle = "#ecd1a3";
    context.fillRect(width / 2 - 20, 0, 40, height);
    context.fillStyle = "#ffffff";
    context.fillRect(20, 96, 78, 66);
    context.fillStyle = "#1c2430";
    for (let bar = 0; bar < 14; bar += 1) context.fillRect(28 + bar * 4.6, 104, bar % 3 ? 2 : 3.4, 30);
    context.fillRect(28, 142, 48, 5);
  });
  const random = seededRandom(77);
  return [
    stock(
      new BoxGeometry(3.4, 2.4, 2.4).translate(0, 1.2, 0),
      new MeshLambertMaterial({ map: card, color: new Color(1.35, 1.35, 1.35) }),
      cells.map((cell) => ({
        cell,
        local: at((random() - 0.5) * 0.6, 0, 0.4, (random() - 0.5) * 0.5, 0.78 + random() * 0.34),
      })),
    ),
  ];
}
