import {
  BoxGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { PAYMENT_GATEWAYS, STACK } from "@/content/year-2026";
import { painted } from "@/lib/year-2026/city/goods";
import type { Landmark } from "@/lib/year-2026/city/landmarks";
import { LOGOS } from "@/lib/year-2026/city/logos";
import { streamMaterial, type SharedUniforms } from "@/lib/year-2026/city/materials";
import { AMBER, CYAN, dark, lattice, light, plate, ring } from "@/lib/year-2026/city/shapes";
import { sign } from "@/lib/year-2026/city/signs";
import { clamp01, mix, smooth } from "@/lib/year-2026/random";

/**
 * The gate over the road where the street ends: a lit cube for every tool, and a
 * payment card for every gateway. They turn to the visitor one after another.
 */

type Tool = (typeof STACK)[number];
type Gateway = (typeof PAYMENT_GATEWAYS)[number];

/** The colour of each logo, lifted where the original is too dark for the night. */
const TOOL_COLORS: Record<Tool, string> = {
  Laravel: "#ff4a3d",
  Python: "#ffd84d",
  FastAPI: "#1fd1b2",
  Flutter: "#5cc8ff",
  "Node.js": "#7bd15f",
  NestJS: "#ff3d6a",
  React: "#61dafb",
  "Next.js": "#b9c6d8",
  Vue: "#4fd694",
  Capacitor: "#3da5ff",
  TypeScript: "#5a9dff",
  MySQL: "#4fb3e8",
  PostgreSQL: "#7da2ff",
  Redis: "#ff5a4d",
  Docker: "#3aa6ff",
  MQTT: "#c86bff",
};

/** Two colours for the face of each card. */
const CARD_COLORS: Record<Gateway, readonly [string, string]> = {
  Stripe: ["#7a73ff", "#3a2fd0"],
  PayPal: ["#1f8fe8", "#07307e"],
  Paymob: ["#2f74ff", "#0a1f66"],
  PayTabs: ["#22b8cf", "#0b4a6b"],
  Tap: ["#64708a", "#262d3b"],
  Moyasar: ["#8b5cf6", "#3b1a86"],
  bKash: ["#f0468c", "#8f0f4b"],
  QiCard: ["#ffb02e", "#a5520a"],
  DirectPay: ["#2fc98a", "#0a5a42"],
};

const GATE = { z: -1082, bottom: 12.6 };

interface Layout {
  /** How many stand in each row. */
  tools: readonly number[];
  cards: readonly number[];
  cube: number;
  card: number;
}
const WIDE: Layout = { tools: [6, 5, 5], cards: [5, 4], cube: 4.5, card: 5.7 };
const UPRIGHT: Layout = { tools: [4, 4, 4, 4], cards: [3, 3, 3], cube: 5.2, card: 7.4 };
const GAP = 0.72;
const CARD_RATIO = 0.63;

/** Places in centred rows, from the top row down, measured from its upper edge. */
function rows(counts: readonly number[], width: number, height: number, gap: number) {
  return counts.flatMap((count, row) =>
    Array.from({ length: count }, (_, col) => ({
      x: (col - (count - 1) / 2) * (width + gap),
      y: -height / 2 - row * (height + gap),
    })),
  );
}
const heightOf = (counts: readonly number[], height: number, gap: number) =>
  counts.length * height + (counts.length - 1) * gap;

function toolFace(tool: Tool, family: string) {
  const color = TOOL_COLORS[tool];
  return painted(384, 384, (context, size) => {
    context.fillStyle = "#070c15";
    context.fillRect(0, 0, size, size);
    const glow = context.createRadialGradient(size / 2, size * 0.42, 10, size / 2, size * 0.45, size * 0.72);
    glow.addColorStop(0, `${color}5c`);
    glow.addColorStop(0.6, `${color}22`);
    glow.addColorStop(1, `${color}10`);
    context.fillStyle = glow;
    context.fillRect(0, 0, size, size);

    const logo = new Path2D(LOGOS[tool]);
    const scale = 8.4;
    context.save();
    context.translate(size / 2 - 12 * scale, size * 0.41 - 12 * scale);
    context.scale(scale, scale);
    context.shadowColor = color;
    context.shadowBlur = 34;
    context.fillStyle = color;
    if (tool === "Python") {
      // Its two snakes: blue above, yellow below.
      const snakes = context.createLinearGradient(4, 0, 20, 24);
      snakes.addColorStop(0.48, "#5aa2e0");
      snakes.addColorStop(0.52, color);
      context.fillStyle = snakes;
    }
    context.fill(logo);
    context.restore();

    context.fillStyle = "#ffffff";
    context.textAlign = "center";
    context.textBaseline = "middle";
    let text = 58;
    do {
      context.font = `650 ${text}px ${family}`;
      text -= 2;
    } while (context.measureText(tool).width > size - 44);
    context.fillText(tool, size / 2, size * 0.845);
  });
}

function cardFace(gateway: Gateway, family: string) {
  return painted(640, Math.round(640 * CARD_RATIO), (context, width, height) => {
    const [from, to] = CARD_COLORS[gateway];
    const face = context.createLinearGradient(0, 0, width, height);
    face.addColorStop(0, from);
    face.addColorStop(1, to);
    context.fillStyle = face;
    context.fillRect(0, 0, width, height);
    // Light that lies across the plastic.
    context.fillStyle = "rgba(255, 255, 255, 0.1)";
    context.beginPath();
    context.arc(width * 0.92, height * 0.02, height * 0.82, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(width * 0.98, height * -0.05, height * 0.56, 0, Math.PI * 2);
    context.fill();

    // The chip, with its contacts.
    const chip = { x: 46, y: 150, w: 92, h: 70 };
    const gold = context.createLinearGradient(chip.x, chip.y, chip.x + chip.w, chip.y + chip.h);
    gold.addColorStop(0, "#fbe7ae");
    gold.addColorStop(1, "#c9973c");
    context.fillStyle = gold;
    context.beginPath();
    context.roundRect(chip.x, chip.y, chip.w, chip.h, 14);
    context.fill();
    context.strokeStyle = "rgba(90, 58, 10, 0.7)";
    context.lineWidth = 3;
    context.beginPath();
    context.roundRect(chip.x + 32, chip.y + 18, 28, 34, 8);
    for (const y of [24, 46]) {
      context.moveTo(chip.x, chip.y + y);
      context.lineTo(chip.x + 32, chip.y + y);
      context.moveTo(chip.x + 60, chip.y + y);
      context.lineTo(chip.x + chip.w, chip.y + y);
    }
    context.stroke();
    // Tap to pay.
    context.strokeStyle = "rgba(255, 255, 255, 0.85)";
    context.lineWidth = 6;
    context.lineCap = "round";
    [16, 30, 44].forEach((radius) => {
      context.beginPath();
      context.arc(156, chip.y + chip.h / 2, radius, -0.7, 0.7);
      context.stroke();
    });

    context.fillStyle = "#ffffff";
    context.textBaseline = "middle";
    context.font = `700 84px ${family}`;
    context.fillText(gateway, 42, 78);
    context.font = `600 40px ${family}`;
    context.fillStyle = "rgba(255, 255, 255, 0.88)";
    context.fillText("••••  ••••  ••••  2026", 44, height - 96);
    context.font = `500 27px ${family}`;
    context.fillStyle = "rgba(255, 255, 255, 0.72)";
    context.fillText("12/26", 46, height - 42);
  });
}

/** Something on the gate that turns to the visitor when its moment comes. */
interface Turning {
  group: Group;
  /** When it begins to turn, as a part of the way through the street. */
  from: number;
  /** Turns it once more. */
  spin: () => void;
  draw: (turned: number, time: number) => void;
}

const FIRST = 0.36;
const LAST = 0.6;
const TURN = 0.1;

/** Goes a little too far and comes back, like something with weight. */
const settle = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;

export function toolGate(shared: SharedUniforms, family: string, upright: boolean): Landmark {
  const layout = upright ? UPRIGHT : WIDE;
  const { cube, card } = layout;
  const cardHeight = card * CARD_RATIO;
  const widest = (counts: readonly number[], width: number) => Math.max(...counts) * (width + GAP) - GAP;
  const inner = Math.max(widest(layout.tools, cube), widest(layout.cards, card)) + 1.8;
  const toolsHeight = heightOf(layout.tools, cube, GAP);
  const heading = 3.1;
  const height = 1 + toolsHeight + heading + heightOf(layout.cards, cardHeight, GAP) + 1;

  const group = new Group();
  group.position.set(0, 0, GATE.z);
  const top = GATE.bottom + height;

  // ---- The steel ----
  const post = 1.7;
  const side = inner / 2 + post / 2;
  const across = (y: number) =>
    lattice(inner + post * 2, post).rotateZ(-Math.PI / 2).translate(-inner / 2 - post, y, 0);
  const steel = new Mesh(
    mergeGeometries([
      lattice(top + post, post).translate(-side, 0, 0),
      lattice(top + post, post).translate(side, 0, 0),
      across(top + post / 2),
      across(GATE.bottom - post / 2),
      new BoxGeometry(post + 1, 0.8, post + 1).translate(-side, 0.4, 0),
      new BoxGeometry(post + 1, 0.8, post + 1).translate(side, 0.4, 0),
    ]),
    dark(0x33445c),
  );
  const back = new Mesh(new PlaneGeometry(inner, height), light(0x03070e));
  back.position.set(0, GATE.bottom + height / 2, -1.6);
  group.add(steel, back);

  // Light that runs up one post, over the top and down the other.
  const edge = side - post / 2 - 0.1;
  [-1, 1].forEach((way, index) => {
    const path = new CatmullRomCurve3(
      [
        [edge * way, 0.8],
        [edge * way, GATE.bottom],
        [edge * way, top - 1],
        [(edge - 1) * way, top],
        [0, top],
      ].map(([x, y]) => new Vector3(x, y, post / 2 + 0.2)),
      false,
      "catmullrom",
      0.02,
    );
    group.add(new Mesh(new TubeGeometry(path, 120, 0.14, 6), streamMaterial(shared, new Color(CYAN), index * 0.1)));
  });
  const sill = new Mesh(
    new BoxGeometry(inner, 0.16, 0.16).translate(0, GATE.bottom, post / 2 + 0.2),
    light(AMBER, 1.5),
  );
  group.add(sill);

  const title = sign("Built with", "#ffffff", family, { framed: false, height: 4.6, glow: 1.2 });
  title.position.set(0, top + post + 2, 0.4);
  const payments = sign("Payments", AMBER, family, { framed: false, height: 2.7, glow: 1.45 });
  const paymentsY = top - 1 - toolsHeight - heading / 2 - 0.05;
  payments.position.set(0, paymentsY, 0.6);
  const rule = (inner - payments.geometry.parameters.width) / 2 - 1.4;
  const rules = new Mesh(
    mergeGeometries(
      [-1, 1].map((way) => new BoxGeometry(rule, 0.1, 0.1).translate(way * (inner / 2 - 0.9 - rule / 2), 0, 0)),
    ),
    light(AMBER, 0.75),
  );
  rules.position.set(0, paymentsY, 0.6);
  group.add(title, payments, rules);

  // ---- The cubes ----
  const count = STACK.length + PAYMENT_GATEWAYS.length;
  const moment = (index: number) => mix(FIRST, LAST - TURN, index / (count - 1));

  const cubeBody = new RoundedBoxGeometry(cube, cube, cube, 3, 0.42);
  const sides = [0, 1, 2, 3].map((quarter) => (quarter * Math.PI) / 2);
  const faces = mergeGeometries(
    sides.map((turn) => plate(cube - 0.42, cube - 0.42, 0.34).translate(0, 0, cube / 2 + 0.02).rotateY(turn)),
  );
  const frames = mergeGeometries(
    sides.map((turn) => ring(cube - 0.5, cube - 0.5, 0.36, 0.11).translate(0, 0, cube / 2 + 0.05).rotateY(turn)),
  );
  const black = dark(0x0b121d);
  const turning: Turning[] = [];

  const cubes = rows(layout.tools, cube, cube, GAP).map(({ x, y }, index) => {
    const tool = STACK[index];
    const holder = new Group();
    holder.position.set(x, top - 1 + y, 0.7);
    const face = new Mesh(faces, new MeshBasicMaterial({ map: toolFace(tool, family) }));
    const frame = new Mesh(frames, light(TOOL_COLORS[tool]));
    const color = new Color(TOOL_COLORS[tool]);
    holder.add(new Mesh(cubeBody, black), face, frame);
    group.add(holder);
    let spins = 0;
    let spun = 0;
    turning.push({
      group: holder,
      from: moment(index),
      spin: () => (spins += 1),
      draw: (turned, time) => {
        spun += (spins - spun) * 0.07;
        const swing = Math.sin(time * 0.7 + index * 1.7) * 0.13 * turned;
        holder.rotation.y = (settle(turned) - 1) * Math.PI + swing + spun * Math.PI * 2;
        const power = smooth(0.35, 1, turned);
        const pulse = Math.max(0, Math.sin(time * 0.9 - index * 0.55)) ** 12;
        face.material.color.setScalar(mix(0.24, 1.18, power));
        frame.material.color.copy(color).multiplyScalar(mix(0.2, 1.15 + pulse * 1.3, power));
      },
    });
    return face;
  });

  // ---- The cards ----
  const cardBody = new RoundedBoxGeometry(card, cardHeight, 0.22, 2, 0.1);
  const cardPlate = plate(card - 0.06, cardHeight - 0.06, 0.34);
  const bothSides = mergeGeometries([
    cardPlate.clone().translate(0, 0, 0.13),
    cardPlate.clone().rotateY(Math.PI).translate(0, 0, -0.13),
  ]);
  const wires = mergeGeometries(
    [-1, 1].map((way) => new CylinderGeometry(0.035, 0.035, GAP + 0.3, 4).translate(way * card * 0.32, cardHeight / 2 + GAP / 2, 0)),
  );
  const wire = dark(0x8a99ad);
  const cards = rows(layout.cards, card, cardHeight, GAP).map(({ x, y }, index) => {
    const holder = new Group();
    // It hangs from its upper edge, so it swings like a sign.
    holder.position.set(x, top - 1 - toolsHeight - heading + y + cardHeight / 2, 1.1);
    const swinging = new Group();
    const face = new Mesh(
      bothSides,
      new MeshBasicMaterial({ map: cardFace(PAYMENT_GATEWAYS[index], family) }),
    );
    swinging.position.y = -cardHeight / 2;
    swinging.add(new Mesh(cardBody, black), face, new Mesh(wires, wire));
    holder.add(swinging);
    group.add(holder);
    let spins = 0;
    let spun = 0;
    turning.push({
      group: holder,
      from: moment(STACK.length + index),
      spin: () => (spins += 1),
      draw: (turned, time) => {
        spun += (spins - spun) * 0.07;
        holder.rotation.x = Math.sin(time * 1.1 + index * 0.9) * 0.05 * turned;
        swinging.rotation.y =
          (settle(turned) - 1) * Math.PI + Math.sin(time * 0.8 + index * 1.3) * 0.09 * turned + spun * Math.PI * 2;
        face.material.color.setScalar(mix(0.26, 1.02, smooth(0.35, 1, turned)));
      },
    });
    return face;
  });

  return {
    group,
    spots: [...cubes, ...cards].map((object, index) => ({
      object,
      label: [...STACK, ...PAYMENT_GATEWAYS][index],
      act: () => turning[index].spin(),
    })),
    update: (local, time) => {
      const lit = smooth(FIRST - 0.06, FIRST + 0.04, local);
      title.material.opacity = lit;
      const paid = smooth(LAST - 0.16, LAST - 0.08, local);
      payments.material.opacity = paid;
      rules.material.color.set(AMBER).multiplyScalar(0.75 * paid);
      turning.forEach(({ from, draw }) => draw(clamp01((local - from) / TURN), time));
    },
  };
}
