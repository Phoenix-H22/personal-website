import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  type Material,
  type Texture,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { buildingMesh } from "@/lib/year-2026/city/buildings";
import { painted } from "@/lib/year-2026/city/goods";
import type { Landmark } from "@/lib/year-2026/city/landmarks";
import { answersRight } from "@/lib/year-2026/city/live";
import { SCREEN, erpScreen, saleScreen } from "@/lib/year-2026/city/screens";
import { CYAN, GREEN, light } from "@/lib/year-2026/city/shapes";
import { sign } from "@/lib/year-2026/city/signs";
import { mix, seededRandom, smooth } from "@/lib/year-2026/random";

/** Two office towers on the avenue, each with a large screen over its entrance. */

const PODIUM = { width: 30, height: 8.6, depth: 20 };
const SHAFT = { width: 27, depth: 17 };
const FRONT = SHAFT.depth / 2;
/** How far the hall reaches behind its glass front. */
const HALL_DEPTH = 5.5;
const MIDDLE = PODIUM.height + 2.6 + SCREEN.height / 2;
const BOARD = MIDDLE + SCREEN.height / 2 + 3.3;

const box = (width: number, height: number, depth: number, x: number, y: number, z: number) =>
  new BoxGeometry(width, height, depth).translate(x, y, z);

const HALL = { width: 768, height: 208 };

/** The back wall of the hall: wood under lamps, two lifts, and a lit desk. */
function hallWall(seed: number): Texture {
  return painted(HALL.width, HALL.height, (brush, width, height) => {
    const wall = brush.createLinearGradient(0, 0, 0, height);
    wall.addColorStop(0, "#f6cf96");
    wall.addColorStop(0.5, "#a87846");
    wall.addColorStop(1, "#5d3f28");
    brush.fillStyle = wall;
    brush.fillRect(0, 0, width, height);
    brush.fillStyle = "rgba(54, 32, 16, 0.22)";
    for (let x = 0; x < width; x += 24) brush.fillRect(x, 0, 2, height);
    for (let x = 40; x < width; x += 98) {
      const wash = brush.createRadialGradient(x, 2, 2, x, 24, 78);
      wash.addColorStop(0, "rgba(255, 247, 226, 0.95)");
      wash.addColorStop(1, "rgba(255, 226, 170, 0)");
      brush.fillStyle = wash;
      brush.fillRect(x - 60, 0, 120, 112);
    }
    const lifts = seed % 2 ? 90 : 520;
    for (const x of [lifts, lifts + 84]) {
      brush.fillStyle = "#3a2b20";
      brush.fillRect(x - 5, 74, 70, height - 74);
      const steel = brush.createLinearGradient(x, 0, x + 60, 0);
      steel.addColorStop(0, "#8d8a86");
      steel.addColorStop(0.5, "#d9d2c6");
      steel.addColorStop(1, "#77726c");
      brush.fillStyle = steel;
      brush.fillRect(x, 80, 60, height - 80);
      brush.fillStyle = "#4b4540";
      brush.fillRect(x + 29, 80, 2, height - 80);
      brush.fillStyle = "#ffe2a8";
      brush.fillRect(x + 22, 62, 16, 5);
    }
    const desk = seed % 2 ? 470 : 130;
    const front = brush.createLinearGradient(0, 144, 0, height);
    front.addColorStop(0, "#f0e2cc");
    front.addColorStop(1, "#8c7355");
    brush.fillStyle = front;
    brush.fillRect(desk, 146, 170, height - 146);
    brush.fillStyle = "#fff6df";
    brush.fillRect(desk - 6, 140, 182, 7);
    // A plant on the other side of the hall.
    brush.fillStyle = "#2f2219";
    brush.fillRect(352, 168, 30, 40);
    brush.strokeStyle = "#35502c";
    brush.lineWidth = 6;
    for (let leaf = -4; leaf <= 4; leaf += 1) {
      brush.beginPath();
      brush.moveTo(367, 170);
      brush.quadraticCurveTo(367 + leaf * 6, 128, 367 + leaf * 13, 118 + Math.abs(leaf) * 8);
      brush.stroke();
    }
  });
}

/** People on their way through, a little out of focus behind the glass. */
function hallPeople(seed: number): Texture {
  const random = seededRandom(seed);
  return painted(HALL.width, HALL.height, (brush, width, height) => {
    brush.clearRect(0, 0, width, height);
    brush.filter = "blur(0.8px)";
    const coats = ["#20242c", "#3a2c28", "#27323c", "#4a3a30", "#1c1d22"];
    const person = (x: number, tall: number, step: number, coat: string) => {
      const feet = height - 6;
      const unit = tall / 8;
      brush.lineCap = "round";
      brush.strokeStyle = "#15161b";
      brush.lineWidth = unit * 0.95;
      for (const way of [-1, 1]) {
        brush.beginPath();
        brush.moveTo(x, feet - unit * 3.9);
        brush.lineTo(x + way * step * 0.5, feet - unit * 1.9);
        brush.lineTo(x + way * step, feet - unit * 0.3);
        brush.stroke();
      }
      brush.fillStyle = coat;
      brush.beginPath();
      brush.roundRect(x - unit * 1.05, feet - unit * 6.9, unit * 2.1, unit * 3.6, unit * 0.7);
      brush.fill();
      brush.strokeStyle = coat;
      brush.lineWidth = unit * 0.62;
      for (const way of [-1, 1]) {
        brush.beginPath();
        brush.moveTo(x + way * unit * 0.9, feet - unit * 6.4);
        brush.lineTo(x + way * unit * 1.25 - step * way * 0.2, feet - unit * 3.8);
        brush.stroke();
      }
      brush.fillStyle = "#a9785a";
      brush.beginPath();
      brush.ellipse(x, feet - unit * 7.55, unit * 0.46, unit * 0.58, 0, 0, Math.PI * 2);
      brush.fill();
      brush.fillStyle = "#1b1512";
      brush.beginPath();
      brush.ellipse(x, feet - unit * 7.75, unit * 0.5, unit * 0.44, 0, Math.PI, Math.PI * 2);
      brush.fill();
    };
    for (const share of [0.09, 0.24, 0.4, 0.66, 0.87]) {
      if (random() < 0.18) continue;
      const x = width * (share + (random() - 0.5) * 0.07);
      const coat = () => coats[Math.floor(random() * coats.length)];
      const tall = mix(66, 74, random());
      person(x, tall, mix(3, 13, random()), coat());
      if (random() < 0.45) person(x + mix(21, 28, random()), tall * mix(0.92, 1.03, random()), mix(2, 9, random()), coat());
    }
  });
}

/** Light that a large screen throws on the wall around it. */
function spill(): Texture {
  return painted(128, 160, (brush, width, height) => {
    brush.clearRect(0, 0, width, height);
    brush.filter = "blur(13px)";
    brush.fillStyle = "#ffffff";
    brush.fillRect(29, 31, width - 58, height - 62);
  });
}

interface TowerOptions {
  name: string;
  color: string;
  family: string;
  /** Height of the main part, and of the smaller part on top of it. */
  heights: readonly [number, number];
  seeds: readonly [number, number];
  picture: Texture;
  facades: Material;
  steel: Material;
  spilled: Texture;
}

function tower({ name, color, family, heights, seeds, picture, facades, steel, spilled }: TowerOptions, seed: number) {
  const group = new Group();
  const [main, upper] = heights;
  const shoulder = PODIUM.height + main;
  const top = shoulder + upper;
  group.add(
    buildingMesh(
      [
        { x: 0, z: 0, ...SHAFT, height: main, base: PODIUM.height, seed: seeds[0] },
        { x: -1.5, z: -1.5, width: 19, depth: 11.5, height: upper, base: shoulder, seed: seeds[1] },
      ],
      facades,
    ),
  );

  const rim = 0.7;
  const half = { x: SCREEN.width / 2, y: SCREEN.height / 2 };
  const { width, height, depth } = PODIUM;
  const glass = depth / 2 - 1;
  const metal = [
    // The entrance: a roof on pillars, with the lit hall behind them.
    box(width, 1.5, depth, 0, height - 0.75, 0),
    box(width + 1.2, 0.35, depth + 3.2, 0, height - 1.6, 0),
    box(width - 1.6, height - 1.5, depth - 2.2 - HALL_DEPTH, 0, (height - 1.5) / 2, -HALL_DEPTH / 2),
    ...[-0.485, -0.25, 0.25, 0.485].map((x) => box(0.8, height, 0.8, width * x, height / 2, depth / 2 - 0.45)),
    // Thin frames that hold the glass, and two doors with handles.
    ...[-0.4, -0.32, -0.16, -0.08, 0.08, 0.16, 0.32, 0.4].map((x) => box(0.16, height - 1.8, 0.2, width * x, (height - 1.8) / 2, glass)),
    box(width - 1.8, 0.14, 0.2, 0, 4.7, glass),
    ...[-1, 1].flatMap((hand) => [
      box(0.2, 4.7, 0.3, hand * 2.1, 2.35, glass + 0.1),
      box(0.16, 4.7, 0.3, hand * 0.1, 2.35, glass + 0.1),
      box(1.9, 0.5, 0.26, hand * 1.1, 0.25, glass + 0.1),
      box(0.12, 1.5, 0.18, hand * 0.45, 2.2, glass + 0.4),
    ]),
    // The screen is a cabinet that stands out from the wall.
    box(SCREEN.width + rim * 2, SCREEN.height + rim * 2, 1.4, 0, MIDDLE, FRONT + 0.5),
    ...[-1, 1].map((hand) => box(rim, SCREEN.height + rim * 2, 0.5, hand * (half.x + rim / 2), MIDDLE, FRONT + 1.4)),
    ...[-1, 1].map((hand) => box(SCREEN.width, rim, 0.5, 0, MIDDLE + hand * (half.y + rim / 2), FRONT + 1.4)),
    // The board that carries the name.
    box(SCREEN.width + rim * 2, 5.4, 1.1, 0, BOARD, FRONT + 0.5),
    // Roof edges, plant rooms, cooling units and a mast.
    box(SHAFT.width + 0.6, 0.9, SHAFT.depth + 0.6, 0, shoulder + 0.2, 0),
    box(19.5, 0.8, 12, -1.5, top + 0.2, -1.5),
    box(8, 3.2, 5.5, -3, top + 2, -2),
    ...[8.9, 11.4].map((x) => box(1.9, 1.5, 2.4, x, shoulder + 1.4, 2)),
    ...[3, 5.4].map((x) => box(1.8, 1.4, 2.2, x, top + 1.3, -1)),
    box(0.3, 13, 0.3, -3, top + 9, -2),
    box(2.6, 0.14, 0.14, -3, top + 8.6, -2),
  ];
  group.add(new Mesh(mergeGeometries(metal), steel));

  const display = new Mesh(
    new PlaneGeometry(SCREEN.width, SCREEN.height),
    new MeshBasicMaterial({ map: picture, color: new Color().setScalar(0.8) }),
  );
  display.position.set(0, MIDDLE, FRONT + 1.25);

  // Behind the glass: people in front, the wall behind them, and the floor between.
  const tall = height - 1.9;
  const wall = new MeshBasicMaterial({ map: hallWall(seed) });
  const lobby = new Mesh(
    mergeGeometries([
      new PlaneGeometry(width - 1.8, tall).translate(0, tall / 2, glass - HALL_DEPTH + 0.1),
      new PlaneGeometry(depth - 2.4, tall).rotateY(Math.PI / 2).translate(width / 2 - 0.75, tall / 2, 0),
      new PlaneGeometry(depth - 2.4, tall).rotateY(-Math.PI / 2).translate(0.75 - width / 2, tall / 2, 0),
    ]),
    wall,
  );
  const inside = new Mesh(
    mergeGeometries([
      new PlaneGeometry(width - 1.8, HALL_DEPTH).rotateX(-Math.PI / 2).translate(0, 0.12, glass - HALL_DEPTH / 2),
      ...[-1, 1].map((hand) =>
        new PlaneGeometry(HALL_DEPTH, tall).rotateY(-hand * Math.PI / 2).translate(hand * (width / 2 - 0.95), tall / 2, glass - HALL_DEPTH / 2),
      ),
    ]),
    light("#8a6440", 0.8),
  );
  const crowd = new Mesh(
    new PlaneGeometry(width - 2.4, tall),
    new MeshBasicMaterial({ map: hallPeople(seed), transparent: true, depthWrite: false }),
  );
  crowd.position.set(0, tall / 2 + 0.1, glass - 2.4);
  const glow = new Mesh(
    new PlaneGeometry(SHAFT.width, SCREEN.height + 13),
    new MeshBasicMaterial({
      map: spilled,
      color: new Color(0.3, 0.42, 0.5),
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  glow.position.set(0, MIDDLE, FRONT + 0.12);
  group.add(inside, crowd, glow);
  const strip = new Mesh(box(width + 1.2, 0.14, 0.12, 0, height - 1.6, depth / 2 + 1.64), light(color, 1.3));

  const title = sign(name, color, family, { framed: false, height: 4.7, glow: 1.35 });
  title.scale.setScalar(Math.min(1, (SCREEN.width - 0.4) / title.geometry.parameters.width));
  title.position.set(0, BOARD, FRONT + 1.12);
  const beacon = new Mesh(box(0.6, 0.6, 0.6, -3, top + 15.7, -2), light("#ff4a3d", 2));
  group.add(display, lobby, strip, title, beacon);
  return { group, title, beacon };
}

export function agents(family: string, environment: Texture, facades: Material, upright: boolean): Landmark {
  const group = new Group();
  const shared = {
    family,
    facades,
    steel: new MeshStandardMaterial({
      color: 0x151b22,
      roughness: 0.45,
      metalness: 0.7,
      envMap: environment,
      envMapIntensity: 0.5,
    }),
    spilled: spill(),
  };
  const questions = erpScreen(family, upright);
  const erp = tower({
    ...shared,
    name: "ERP agent",
    color: CYAN,
    heights: [58, 20],
    seeds: [0.297, 0.297],
    picture: questions.texture,
  }, 3);
  erp.group.position.set(-29, 0, -499);
  erp.group.rotation.y = 0.12;

  const chat = saleScreen(family, upright);
  const sale = tower({
    ...shared,
    name: "WhatsApp agent",
    color: GREEN,
    heights: [50, 14],
    seeds: [0.02, 0.02],
    picture: chat.texture,
  }, 8);
  sale.group.position.set(29, 0, -512);
  sale.group.rotation.y = -0.12;
  group.add(erp.group, sale.group);

  return {
    group,
    update: (local, time) => {
      questions.show(answersRight(local));
      chat.show(local);
      // From the inbox the two names would only sit behind the names of the channels.
      const near = smooth(-0.42, -0.2, local);
      [erp, sale].forEach(({ title, beacon }, index) => {
        title.material.opacity = near;
        const blink = Math.max(0, Math.sin(time * 2 + index * 2)) ** 4;
        beacon.material.color.setRGB(1, 0.2, 0.14).multiplyScalar(0.4 + 2.2 * blink);
      });
    },
  };
}
