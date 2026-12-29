import {
  AdditiveBlending,
  BoxGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  Quaternion,
  RingGeometry,
  Shape,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Texture,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { bouquets, chocolates, medicines, painted, parcels, type Placed } from "@/lib/year-2026/city/goods";
import type { Landmark, Spot } from "@/lib/year-2026/city/landmarks";
import { MACHINE_QR } from "@/lib/year-2026/city/qr";
import { GREEN, dark, light, plate, ring } from "@/lib/year-2026/city/shapes";
import { machineInView } from "@/lib/year-2026/city/live";
import { sign } from "@/lib/year-2026/city/signs";
import { clamp01, mix, seededRandom, smooth } from "@/lib/year-2026/random";

/**
 * The three connected machines, drawn after the real ones: a wall of clear
 * lockers with white light in every edge, and two cabinets where a visitor
 * scans, pays or shows a prescription, and one small door opens.
 */

const UP = new Vector3(0, 1, 0);
const ONE = new Vector3(1, 1, 1);
const GOLD = "#f2c069";

/** One compartment, by its middle and size. */
interface Cell {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface CabinetOptions {
  name: string;
  nameColor: string;
  family: string;
  environment: Texture;
  width: number;
  /** Top of the compartments. The name goes above. */
  top: number;
  depth: number;
  cells: readonly Cell[];
  metal: { color: number; roughness: number };
  lamp: { color: string; from: "left" | "top" | "edges"; power: number };
  goods: readonly { mesh: InstancedMesh; placed: readonly Placed[] }[];
  /** Compartments whose goods turn slowly, like a jeweller's window. */
  turning?: ReadonlySet<number>;
}

function grid(cols: number, rows: number, left: number, base: number, width: number, height: number, gap: number): Cell[] {
  return Array.from({ length: cols * rows }, (_, index) => ({
    x: left + (index % cols) * (width + gap) + width / 2,
    y: base + (rows - 1 - Math.floor(index / cols)) * (height + gap) + height / 2,
    width,
    height,
  }));
}

/** The walls inside every compartment, with the light of its own lamp painted on. */
function interiors(cells: readonly Cell[], depth: number, { color, from, power }: CabinetOptions["lamp"]) {
  const lamp = new Color(color);
  const parts = cells.flatMap(({ x, y, width, height }) => {
    const walls = [
      new PlaneGeometry(width, height, 5, 5).translate(0, 0, -depth),
      new PlaneGeometry(depth, height, 4, 5).rotateY(Math.PI / 2).translate(-width / 2, 0, -depth / 2),
      new PlaneGeometry(depth, height, 4, 5).rotateY(-Math.PI / 2).translate(width / 2, 0, -depth / 2),
      new PlaneGeometry(width, depth, 5, 4).rotateX(-Math.PI / 2).translate(0, -height / 2, -depth / 2),
      new PlaneGeometry(width, depth, 5, 4).rotateX(Math.PI / 2).translate(0, height / 2, -depth / 2),
    ];
    for (const wall of walls) {
      const position = wall.getAttribute("position");
      const colors: number[] = [];
      for (let index = 0; index < position.count; index += 1) {
        const px = position.getX(index);
        const py = position.getY(index);
        const pz = position.getZ(index) + 0.3;
        const side = width / 2 - Math.abs(px);
        const end = height / 2 - Math.abs(py);
        const away = { left: px + width / 2, top: height / 2 - py, edges: Math.min(side, end) }[from];
        // Corners are darker, as in any box.
        const corner = 0.72 + 0.28 * Math.min(1, Math.max(side, 0.12) * 1.4) * Math.min(1, Math.max(end, 0.12) * 1.4);
        const lit = (0.05 + power / (1 + (away ** 2 + pz ** 2) * 0.16)) * corner;
        colors.push(lamp.r * lit, lamp.g * lit, lamp.b * lit);
      }
      wall.setAttribute("color", new Float32BufferAttribute(colors, 3));
      wall.translate(x, y, 0);
    }
    return walls;
  });
  return new Mesh(mergeGeometries(parts), new MeshBasicMaterial({ vertexColors: true }));
}

function lampStrips(cells: readonly Cell[], from: "left" | "top" | "edges"): BufferGeometry {
  return mergeGeometries(
    cells.flatMap(({ x, y, width, height }) => {
      const upright = (side: number) => new BoxGeometry(0.13, height, 0.13).translate(x + side * (width / 2 - 0.06), y, -0.2);
      const flat = (side: number) => new BoxGeometry(width, 0.13, 0.13).translate(x, y + side * (height / 2 - 0.06), -0.2);
      if (from === "left") return [upright(-1)];
      if (from === "top") return [flat(1)];
      return [upright(-1), upright(1), flat(1), flat(-1)];
    }),
  );
}

/** Clear plastic with two streaks of the city in it. */
function glassMaterial(environment: Texture) {
  const streaks = painted(256, 256, (context) => {
    context.fillStyle = "rgba(190, 220, 255, 0.07)";
    context.fillRect(0, 0, 256, 256);
    for (const [start, width, strength] of [[40, 46, 0.2], [104, 14, 0.14]]) {
      context.fillStyle = `rgba(225, 240, 255, ${strength})`;
      context.beginPath();
      context.moveTo(start + 90, 0);
      context.lineTo(start + 90 + width, 0);
      context.lineTo(start - 40 + width, 256);
      context.lineTo(start - 40, 256);
      context.fill();
    }
  });
  return new MeshStandardMaterial({
    map: streaks,
    transparent: true,
    depthWrite: false,
    roughness: 0.08,
    metalness: 0.6,
    envMap: environment,
    envMapIntensity: 0.9,
  });
}

const DOOR_LAP = 0.14;

function doorSet(cells: readonly (Cell & { id: number })[], frame: MeshBasicMaterial | MeshStandardMaterial, environment: Texture) {
  // A little larger than the opening, so no thin line of light shows around a shut door.
  const width = cells[0].width + DOOR_LAP;
  const height = cells[0].height + DOOR_LAP;
  const bar = 0.17;
  const pane = new PlaneGeometry(width - bar, height - bar).translate(width / 2, 0, 0.05);
  const bars = mergeGeometries([
    new BoxGeometry(bar, height, 0.24).translate(bar / 2, 0, 0),
    new BoxGeometry(bar, height, 0.24).translate(width - bar / 2, 0, 0),
    new BoxGeometry(width, bar, 0.24).translate(width / 2, height / 2 - bar / 2, 0),
    new BoxGeometry(width, bar, 0.24).translate(width / 2, -height / 2 + bar / 2, 0),
    new BoxGeometry(0.16, Math.min(1.5, height * 0.3), 0.26).translate(width - 0.5, 0, 0.26),
  ]);
  const glass = new InstancedMesh(pane, glassMaterial(environment), cells.length);
  const frames = new InstancedMesh(bars, frame, cells.length);
  glass.frustumCulled = false;
  frames.frustumCulled = false;
  glass.renderOrder = 2;
  return { cells, glass, frames };
}

function cabinet(options: CabinetOptions) {
  const { name, nameColor, family, environment, width, top, depth, cells, metal, lamp, goods, turning } = options;
  const group = new Group();
  const steel = new MeshStandardMaterial({ ...metal, metalness: 0.7, envMap: environment, envMapIntensity: 0.8 });

  const face = new Shape([
    new Vector2(-width / 2, 0.7),
    new Vector2(width / 2, 0.7),
    new Vector2(width / 2, top),
    new Vector2(-width / 2, top),
  ]);
  for (const cell of cells) {
    const hole = new Path();
    const x = cell.width / 2;
    const y = cell.height / 2;
    hole.moveTo(cell.x - x, cell.y - y);
    hole.lineTo(cell.x - x, cell.y + y);
    hole.lineTo(cell.x + x, cell.y + y);
    hole.lineTo(cell.x + x, cell.y - y);
    hole.closePath();
    face.holes.push(hole);
  }
  const front = new Mesh(new ExtrudeGeometry(face, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.3), steel);
  const full = depth + 0.6;
  const fascia = 5.2;
  const shell = new Mesh(
    mergeGeometries([
      new BoxGeometry(0.3, top, full).translate(-width / 2 - 0.1, top / 2 + 0.4, -full / 2),
      new BoxGeometry(0.3, top, full).translate(width / 2 + 0.1, top / 2 + 0.4, -full / 2),
      new BoxGeometry(width, top, 0.3).translate(0, top / 2 + 0.4, -full),
      new BoxGeometry(width + 0.9, fascia, full + 0.7).translate(0, top + fascia / 2, -full / 2 + 0.1),
      new BoxGeometry(width - 0.6, 0.7, full - 0.8).translate(0, 0.35, -full / 2),
    ]),
    steel,
  );
  const nameplate = new Mesh(new PlaneGeometry(width + 0.3, fascia - 0.6), light(0x03060c));
  nameplate.position.set(0, top + fascia / 2, 0.47);
  const trim = new Mesh(
    mergeGeometries([
      new BoxGeometry(width + 0.9, 0.1, 0.1).translate(0, top + 0.12, 0.5),
      new BoxGeometry(width + 0.9, 0.1, 0.1).translate(0, top + fascia - 0.12, 0.5),
    ]),
    light(nameColor, 1.6),
  );
  const title = sign(name, nameColor, family, { framed: false, height: 4.7, glow: 1.5 });
  title.scale.setScalar(Math.min(1, (width - 1) / title.geometry.parameters.width));
  title.position.set(0, top + fascia / 2, 0.52);

  const strips = new Mesh(lampStrips(cells, lamp.from), light(lamp.color, lamp.from === "edges" ? 1.25 : 2));
  const spill = new Mesh(
    new PlaneGeometry(width * 1.7, 30).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({
      map: painted(128, 128, (context) => {
        const pool = context.createRadialGradient(64, 40, 4, 64, 46, 62);
        pool.addColorStop(0, "rgba(255,255,255,0.5)");
        pool.addColorStop(0.5, "rgba(255,255,255,0.14)");
        pool.addColorStop(1, "rgba(255,255,255,0)");
        context.fillStyle = pool;
        context.fillRect(0, 0, 128, 128);
      }),
      color: new Color(lamp.color).multiplyScalar(0.55),
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      toneMapped: false,
    }),
  );
  spill.position.set(0, 0.07, 9);
  group.add(front, shell, nameplate, trim, title, strips, spill, interiors(cells, depth, lamp));

  const numbered = cells.map((cell, id) => ({ ...cell, id }));
  const sizes = [...new Set(cells.map(({ height }) => height))];
  const doorFrame =
    lamp.from === "edges"
      ? light("#eaf3ff", 1.25)
      : new MeshStandardMaterial({ color: 0x2b3038, roughness: 0.3, metalness: 0.9, envMap: environment, envMapIntensity: 1.8 });
  const sets = sizes.map((height) => doorSet(numbered.filter((cell) => cell.height === height), doorFrame, environment));
  sets.forEach(({ glass, frames }) => group.add(glass, frames));

  // A small light beside every door: calm while it is shut, green while it is open.
  const lights = new InstancedMesh(new CircleGeometry(0.13, 10), new MeshBasicMaterial(), cells.length);
  const matrix = new Matrix4();
  cells.forEach((cell, index) => {
    matrix.makeTranslation(cell.x + cell.width / 2 - 0.5, cell.y + cell.height / 2 - 0.45, 0.2);
    lights.setMatrixAt(index, matrix);
    lights.setColorAt(index, new Color(lamp.color));
  });
  lights.frustumCulled = false;
  group.add(lights);

  const inside = cells.map((): Placed[] => []);
  for (const { mesh, placed } of goods) {
    group.add(mesh);
    placed.forEach((item) => inside[item.cell].push(item));
  }

  const shut = new Color(lamp.color).multiplyScalar(0.8);
  const open = new Color(GREEN).multiplyScalar(2.6);
  const colour = new Color();
  const turn = new Quaternion();
  const place = new Vector3();
  const pivot = new Matrix4();
  const amounts = cells.map(() => -1);

  const setDoor = (set: (typeof sets)[number], index: number, amount: number) => {
    const { x, y, width: w } = set.cells[index];
    turn.setFromAxisAngle(UP, -amount * 1.42);
    matrix.compose(place.set(x - (w + DOOR_LAP) / 2, y, 0.26), turn, ONE);
    set.glass.setMatrixAt(index, matrix);
    set.frames.setMatrixAt(index, matrix);
    set.glass.instanceMatrix.needsUpdate = true;
    set.frames.instanceMatrix.needsUpdate = true;
  };

  /** Opens each door by so much. The goods slide forward behind an open door. */
  const show = (amountOf: (cell: number) => number, time: number) => {
    sets.forEach((set) =>
      set.cells.forEach(({ id }, index) => {
        const amount = amountOf(id);
        const moved = Math.abs(amount - amounts[id]) > 0.0005;
        if (moved) {
          setDoor(set, index, amount);
          lights.setColorAt(id, colour.copy(shut).lerp(open, clamp01(amount * 4)));
          lights.instanceColor!.needsUpdate = true;
        }
        if (moved || turning?.has(id)) {
          const cell = cells[id];
          const slide = smooth(0.45, 1, amount) * 2.3;
          turn.setFromAxisAngle(UP, turning?.has(id) ? time * 0.35 + id * 1.3 : 0);
          pivot.compose(place.set(cell.x, cell.y - cell.height / 2, -depth * 0.55 + slide), turn, ONE);
          for (const { mesh, index: item, local } of inside[id]) {
            mesh.setMatrixAt(item, matrix.multiplyMatrices(pivot, local));
            mesh.instanceMatrix.needsUpdate = true;
          }
        }
        amounts[id] = amount;
      }),
    );
  };
  show(() => 0, 0);

  return { group, sets, show };
}

// ---- Smart lockers -----------------------------------------------------------------

function lockers(family: string, environment: Texture): Landmark {
  const cells = grid(6, 4, -17.05, 1.5, 5.4, 5.2, 0.34);
  const random = seededRandom(40);
  const plans = cells.map((_, index) => ({
    start: 0.02 + random() * 0.24,
    opens: [2, 7, 9, 12, 16, 17, 21].includes(index),
  }));
  const { group, sets, show } = cabinet({
    name: "Smart lockers",
    nameColor: "#f2f7ff",
    family,
    environment,
    width: 34.8,
    top: 23.8,
    depth: 4.8,
    cells,
    metal: { color: 0x8896aa, roughness: 0.5 },
    lamp: { color: "#a9cbff", from: "edges", power: 0.62 },
    goods: parcels(cells.flatMap((_, index) => (plans[index].opens || index % 4 === 1 ? [index] : []))),
  });
  group.position.set(-22, 0, -638);
  group.rotation.y = 0.62;

  // The small holes that let air through the clear back wall.
  const holes = [
    [1, 0],
    [6, 0.42],
    [12, 0.84],
    [18, 1.26],
  ].flatMap(([count, out]) =>
    Array.from({ length: count }, (_, index) => {
      const angle = (index / count) * Math.PI * 2;
      return new CircleGeometry(0.075, 6).translate(Math.cos(angle) * out, Math.sin(angle) * out, 0);
    }),
  );
  const vents = new InstancedMesh(mergeGeometries(holes), light("#e6f0ff", 0.95), cells.length);
  const matrix = new Matrix4();
  cells.forEach(({ x, y }, index) => vents.setMatrixAt(index, matrix.makeTranslation(x, y + 0.7, -4.75)));
  vents.frustumCulled = false;
  const wheel = new CylinderGeometry(0.42, 0.42, 0.4, 16).rotateZ(Math.PI / 2);
  const wheels = new Mesh(
    mergeGeometries([-16, 0, 16].map((x) => wheel.clone().translate(x, 0.42, -0.4))),
    dark(0x0a0d12),
  );
  group.add(vents, wheels);

  // The camera flies past so close that the white edges would outshine the heading.
  const lit = new Map<MeshBasicMaterial, Color>();
  group.traverse((object) => {
    if (object instanceof Mesh && object.material instanceof MeshBasicMaterial) {
      lit.set(object.material, object.material.color.clone());
    }
  });

  // A click turns a door the other way round, wherever the tour has left it.
  const turned = cells.map(() => ({ on: false, amount: 0 }));
  let last = 0;
  let tries = 0;
  return {
    group,
    spots: sets.map(({ glass, cells: own }) => ({
      object: glass,
      label: "Open this door",
      act: (instance) => {
        const door = turned[own[instance].id];
        door.on = !door.on;
      },
    })),
    tryIt: () => {
      const door = turned[(tries * 5 + 8) % turned.length];
      door.on = !door.on;
      tries += 1;
    },
    update: (local, time) => {
      const strength = 1 - 0.62 * smooth(0.26, 0.35, local);
      lit.forEach((full, material) => material.color.copy(full).multiplyScalar(strength));
      const step = 1 - Math.exp(-Math.min(0.1, Math.max(0, time - last)) * 7);
      last = time;
      turned.forEach((door) => {
        door.amount += ((door.on ? 1 : 0) - door.amount) * step;
      });
      show((id) => {
        const { start, opens } = plans[id];
        const byTour = opens ? smooth(start - 0.06, start + 0.1, local) : 0;
        return mix(byTour, 1 - byTour, turned[id].amount);
      }, time);
    },
  };
}

// ---- Machines with a screen --------------------------------------------------------

type Draw = (context: CanvasRenderingContext2D, center: number) => void;

const SCREEN = { width: 512, height: 704 };

function screenTexture(family: string, color: string, heading: string, draw: Draw, note: string): Texture {
  return painted(SCREEN.width, SCREEN.height, (context, width, height) => {
    const back = context.createLinearGradient(0, 0, 0, height);
    back.addColorStop(0, "#1b1230");
    back.addColorStop(1, "#090611");
    context.fillStyle = back;
    context.fillRect(0, 0, width, height);
    context.textAlign = "center";
    context.fillStyle = "#ffffff";
    context.font = `650 58px ${family}`;
    context.fillText(heading, width / 2, 100);
    context.fillStyle = color;
    context.strokeStyle = color;
    context.lineCap = "round";
    context.lineJoin = "round";
    draw(context, width / 2);
    context.fillStyle = color;
    context.font = `600 42px ${family}`;
    context.fillText(note, width / 2, 648);
  });
}

const drawQr: Draw = (context, center) => {
  const size = 13;
  const span = MACHINE_QR.length * size;
  const quiet = size * 3;
  context.fillStyle = "#fff3df";
  context.beginPath();
  context.roundRect(center - span / 2 - quiet, 142, span + quiet * 2, span + quiet * 2, 20);
  context.fill();
  context.fillStyle = "#170a26";
  MACHINE_QR.forEach((line, row) =>
    [...line].forEach((mark, col) => {
      if (mark === "#") context.fillRect(center - span / 2 + col * size, 142 + quiet + row * size, size, size);
    }),
  );
};

const drawPrescription: Draw = (context, center) => {
  context.fillStyle = "#f4fffa";
  context.beginPath();
  context.roundRect(center - 165, 150, 330, 420, 22);
  context.fill();
  context.fillStyle = "#0c8f58";
  context.fillRect(center - 20, 186, 40, 108);
  context.fillRect(center - 54, 220, 108, 40);
  context.fillStyle = "#9fb5ab";
  [250, 190, 230, 150].forEach((length, index) => context.fillRect(center - 125, 338 + index * 50, length, 18));
};

const drawTick: Draw = (context, center) => {
  context.beginPath();
  context.arc(center, 350, 140, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "#0a0713";
  context.lineWidth = 34;
  context.beginPath();
  context.moveTo(center - 62, 354);
  context.lineTo(center - 16, 402);
  context.lineTo(center + 68, 302);
  context.stroke();
};

const drawOpenLock: Draw = (context, center) => {
  context.beginPath();
  context.roundRect(center - 105, 340, 210, 170, 26);
  context.fill();
  context.lineWidth = 32;
  context.beginPath();
  context.moveTo(center - 66, 330);
  context.lineTo(center - 66, 270);
  context.arc(center, 262, 66, Math.PI, Math.PI * 1.9);
  context.stroke();
  context.fillStyle = "#0a0713";
  context.beginPath();
  context.arc(center, 412, 22, 0, Math.PI * 2);
  context.fill();
  context.fillRect(center - 9, 416, 18, 50);
};

/** How long one sale takes after a click, in seconds, and when the door shuts again. */
const SALE = { seconds: 2.8, shutAfter: 8 };

interface SellerOptions extends Omit<CabinetOptions, "name" | "family" | "environment"> {
  name: string;
  screens: readonly [Texture, Texture, Texture];
  screenAt: { x: number; y: number };
  /** This screen reads a paper, so a line of light runs over it. */
  scanner?: boolean;
  position: [number, number, number];
  turn: number;
  /** The doors the tour opens, and the part of the section in which it does. */
  tour: { doors: readonly number[]; from: number; to: number };
  /** The doors a button opens, one after the other. */
  tryDoors: readonly number[];
  labels: (cell: number) => string;
}

function seller(family: string, environment: Texture, options: SellerOptions): Landmark {
  const { screens, screenAt, scanner, position, turn, tour, tryDoors, labels, nameColor } = options;
  const { group, sets, show } = cabinet({ ...options, family, environment });
  group.position.set(...position);
  group.rotation.y = turn;

  const size = { width: 6, height: 8.25 };
  const screen = new Mesh(plate(size.width, size.height, 0.3), new MeshBasicMaterial({ map: screens[0] }));
  screen.position.set(screenAt.x, screenAt.y, 0.3);
  // Only one of these is on the screen at a time, but all must be ready.
  screen.userData.textures = screens;
  const bezel = new Mesh(new BoxGeometry(size.width + 0.6, size.height + 0.6, 0.24), dark(0x05070b));
  bezel.position.set(screenAt.x, screenAt.y, 0.14);
  const rim = new Mesh(ring(size.width + 0.4, size.height + 0.4, 0.4, 0.09), light(nameColor, 1.5));
  rim.position.set(screenAt.x, screenAt.y, 0.31);
  const beam = new Mesh(new PlaneGeometry(4.7, 0.09), light(nameColor, 2.2));
  beam.position.set(screenAt.x, screenAt.y, 0.36);
  // The card reader under the screen.
  const reader = new Mesh(new BoxGeometry(2.7, 2.2, 0.9), dark(0x0b0f16));
  reader.position.set(screenAt.x, screenAt.y - 6.9, 0.35);
  const waves = new Mesh(
    mergeGeometries(
      [0.4, 0.72, 1.04].map((radius) =>
        new RingGeometry(radius, radius + 0.13, 20, 1, -0.75, 1.5).translate(-0.6, 0, 0),
      ),
    ),
    light(nameColor, 1.3),
  );
  waves.position.set(screenAt.x, screenAt.y - 6.9, 0.82);
  group.add(bezel, screen, rim, beam, reader, waves);

  let tries = 0;
  let sale = { cell: tour.doors[0], at: -Infinity };
  const start = (cell: number, time: number) => {
    if (time - sale.at > SALE.shutAfter || cell !== sale.cell) sale = { cell, at: time };
  };
  return {
    group,
    spots: [
      ...sets.map(
        ({ glass, cells }): Spot => ({
          object: glass,
          label: labels(cells[0].id),
          act: (instance, time) => start(cells[instance].id, time),
        }),
      ),
      { object: screen, label: labels(tour.doors[0]), act: (_, time) => start(tour.doors[0], time) },
    ],
    tryIt: (_, time) => {
      start(tryDoors[tries % tryDoors.length], time);
      tries += 1;
    },
    update: (local, time) => {
      const since = time - sale.at;
      const buying = since < SALE.shutAfter + 0.6;
      const byTour = clamp01((local - tour.from) / (tour.to - tour.from));
      const run = buying ? clamp01(since / SALE.seconds) : byTour;
      const step = run < 0.36 ? 0 : run < 0.58 ? 1 : 2;
      screen.material.map = screens[step];
      beam.visible = step === 0 && Boolean(scanner);
      beam.position.y = screenAt.y + 0.35 + Math.sin(time * 2.4) * 2.2;
      const opened = smooth(0.58, 0.95, byTour);
      const bought = smooth(0.58, 0.95, clamp01(since / SALE.seconds)) * (1 - smooth(SALE.shutAfter, SALE.shutAfter + 0.6, since));
      show((id) => Math.max(tour.doors.includes(id) ? opened : 0, buying && id === sale.cell ? bought : 0), time);
    },
  };
}

export function machines(family: string, environment: Texture, simple: boolean): Landmark {
  const group = new Group();

  const sweets = grid(2, 5, -13.25, 1.8, 4.1, 4.1, 0.5);
  const flowers = grid(2, 3, 3.05, 1.8, 4.9, 7.17, 0.5);
  const sweetIds = sweets.map((_, index) => index);
  const flowerIds = flowers.map((_, index) => index + sweets.length);

  const doses = grid(4, 4, -5.1, 1.8, 3.9, 4.9, 0.5);
  const parts = [
    lockers(family, environment),
    seller(family, environment, {
      name: "Flowers & chocolate",
      nameColor: GOLD,
      width: 27.7,
      top: 24.8,
      depth: 5.4,
      cells: [...sweets, ...flowers],
      metal: { color: 0x1d1a1e, roughness: 0.42 },
      lamp: { color: "#ffbe74", from: "left", power: 1.25 },
      goods: [...chocolates(sweetIds, environment), ...bouquets(flowerIds, simple)],
      turning: new Set(flowerIds),
      screens: [
        screenTexture(family, GOLD, "Scan to order", drawQr, "Pay on your phone"),
        screenTexture(family, GOLD, "Paid", drawTick, "Thank you"),
        screenTexture(family, GOLD, "Door open", drawOpenLock, "Collect your order"),
      ],
      screenAt: { x: -0.75, y: 16 },
      position: [23.5, 0, -665],
      turn: -0.5,
      tour: { doors: [4, 12], from: 0.31, to: 0.5 },
      tryDoors: [13, 3, 10, 7, 15],
      labels: (cell) => (cell < sweets.length ? "Buy chocolate" : "Buy flowers"),
    }),
    seller(family, environment, {
      name: "Medicine",
      nameColor: GREEN,
      width: 25,
      top: 23.4,
      depth: 4.6,
      cells: doses,
      metal: { color: 0x9fb0b8, roughness: 0.5 },
      lamp: { color: "#c9ffe6", from: "top", power: 1.05 },
      goods: medicines(doses.map((_, index) => index), environment),
      screens: [
        screenTexture(family, GREEN, "Prescription", drawPrescription, "Checking"),
        screenTexture(family, GREEN, "Approved", drawTick, "One moment"),
        screenTexture(family, GREEN, "Door open", drawOpenLock, "Collect your medicine"),
      ],
      screenAt: { x: -8.8, y: 15 },
      scanner: true,
      position: [-22, 0, -702],
      turn: 0.42,
      tour: { doors: [5], from: 0.56, to: 0.72 },
      tryDoors: [10, 3, 6, 13],
      labels: () => "Collect medicine",
    }),
  ];
  parts.forEach((part) => group.add(part.group));
  return {
    group,
    spots: parts.flatMap(({ spots = [] }) => spots),
    // The machine the camera stands in front of at this point of the section.
    tryIt: (local, time) => parts[machineInView(local)].tryIt?.(local, time),
    update: (local, ...rest) => {
      // Until its turn comes, only a corner of the last one would show behind the others.
      const grown = smooth(0.5, 0.62, local);
      parts[2].group.visible = grown > 0;
      parts[2].group.scale.y = Math.max(0.001, grown);
      parts.forEach((part) => part.update?.(local, ...rest));
    },
  };
}
