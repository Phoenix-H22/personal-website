import {
  BoxGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { CLIENT_PLATFORMS, SAAS_PRODUCTS, STORE_APPS } from "@/content/year-2026";
import { toolGate } from "@/lib/year-2026/city/gate";
import { painted } from "@/lib/year-2026/city/goods";
import type { Landmark, Spot } from "@/lib/year-2026/city/landmarks";
import type { SharedUniforms } from "@/lib/year-2026/city/materials";
import { AMBER, CYAN, PINK, dark, light } from "@/lib/year-2026/city/shapes";
import { sign } from "@/lib/year-2026/city/signs";
import { SITE } from "@/lib/year-2026/city/plan";
import type { CanonicalProjectSlug } from "@/lib/portfolio/projects/canonical-projects";
import { seededRandom } from "@/lib/year-2026/random";

/**
 * The street at the end of the tour: one lit shop for every product, and a gate
 * over the road with the tools behind them.
 */

type Product = (typeof STORE_APPS | typeof SAAS_PRODUCTS | typeof CLIENT_PLATFORMS)[number];

/** Neon drawings for the windows, on a 24 by 24 grid. */
const DRAWINGS: Record<Product, string> = {
  Shopify: "M6 8h12l1.2 12.5H4.8L6 8Z M9 11V7a3 3 0 0 1 6 0v4",
  WooCommerce: "M2.5 4h2.6l2.8 11.5h10.4l2.2-8.3H6 M9.4 19.6a1.1 1.1 0 1 0 .01 0 M16.8 19.6a1.1 1.1 0 1 0 .01 0",
  Salla: "M3.5 10h17l-1.8 10.5H5.3L3.5 10Z M8 10l3.2-6.5 M16 10l-3.2-6.5 M9 13.4v3.8 M12 13.4v3.8 M15 13.4v3.8",
  Nabd: "M1.5 12.5h5.2l2.6-8 4.2 15 2.7-7h6.3",
  Autopay: "M2.5 6h19v12.5h-19Z M2.5 10.2h19 M6 15h4.5 M17 15h1.5",
  "Dive With Us": "M3.5 6h15v5a3.4 3.4 0 0 1-3.4 3.4c-2 0-2.4-2.2-4.1-2.2s-2.1 2.2-4.1 2.2A3.4 3.4 0 0 1 3.5 11Z M21.5 3v9 M2 19.5c2-1.8 3.4-1.8 5 0s3.4 1.8 5 0 3.4-1.8 5 0 3.4 1.8 5 0",
  DreamCrowd: "M12 10.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M6.8 19.5c0-3.6 2.2-5.6 5.2-5.6s5.2 2 5.2 5.6 M5 11.2a2.2 2.2 0 1 0-.01 0 M19 11.2a2.2 2.2 0 1 0 .01 0 M1.5 18c0-2.2 1.2-3.6 3.4-3.8 M22.5 18c0-2.2-1.2-3.6-3.4-3.8",
};

const PAGES: Partial<Record<Product, CanonicalProjectSlug>> = { Nabd: "nabd", Autopay: "autopay-eg" };

const SHOP = { width: 13.4, height: 12.6, depth: 5, fascia: 3.7 };

/** The whole front as one picture: a window with a neon drawing, and a door. */
function shopFront(drawing: string, color: string, seed: number) {
  return painted(1024, 960, (context, width, height) => {
    context.fillStyle = "#080c14";
    context.fillRect(0, 0, width, height);
    const pane = (x: number, y: number, w: number, h: number) => {
      const glow = context.createRadialGradient(x + w / 2, y + h * 0.42, 20, x + w / 2, y + h / 2, h * 0.86);
      glow.addColorStop(0, `${color}66`);
      glow.addColorStop(0.55, `${color}24`);
      glow.addColorStop(1, "#070a12");
      context.fillStyle = "#0b111d";
      context.fillRect(x, y, w, h);
      context.fillStyle = glow;
      context.fillRect(x, y, w, h);
      context.strokeStyle = "#3b485c";
      context.lineWidth = 14;
      context.strokeRect(x, y, w, h);
    };
    pane(48, 130, 610, 640);
    pane(726, 130, 250, 800);

    // What the shop has on its shelf: bags, boxes and bottles.
    const random = seededRandom(seed);
    for (let x = 92; x < 580; ) {
      const kind = Math.floor(random() * 3);
      const w = [62, 74, 26][kind] * (0.85 + random() * 0.3);
      const h = [70, 48, 84][kind] * (0.85 + random() * 0.3);
      const top = 750 - h;
      context.fillStyle = `${color}${random() > 0.5 ? "5c" : "3a"}`;
      context.strokeStyle = `${color}8c`;
      context.lineWidth = 4;
      context.beginPath();
      if (kind === 0) {
        context.roundRect(x, top, w, h, [3, 3, 6, 6]);
        context.fill();
        context.beginPath();
        context.arc(x + w / 2, top + 2, w * 0.22, Math.PI, 0);
        context.stroke();
      } else if (kind === 1) {
        context.roundRect(x, top, w, h, 4);
        context.fill();
        context.fillRect(x + w * 0.42, top, w * 0.16, h);
        context.fillRect(x, top, w, 8);
      } else {
        context.roundRect(x, top + 22, w, h - 22, [9, 9, 4, 4]);
        context.roundRect(x + w * 0.3, top, w * 0.4, 24, 3);
        context.fill();
      }
      x += w + 16;
    }
    context.fillStyle = `${color}80`;
    context.fillRect(76, 750, 554, 8);

    context.save();
    context.translate(353, 400);
    context.scale(16.5, 16.5);
    context.translate(-12, -12);
    context.lineCap = "round";
    context.lineJoin = "round";
    const line = new Path2D(drawing);
    context.shadowColor = color;
    context.shadowBlur = 46;
    context.strokeStyle = color;
    context.lineWidth = 1.25;
    context.stroke(line);
    context.stroke(line);
    context.shadowBlur = 0;
    context.strokeStyle = "rgba(255, 255, 255, 0.92)";
    context.lineWidth = 0.5;
    context.stroke(line);
    context.restore();

    // The street mirrored in the glass.
    context.fillStyle = "rgba(200, 225, 255, 0.05)";
    context.beginPath();
    context.moveTo(420, 130);
    context.lineTo(560, 130);
    context.lineTo(330, 770);
    context.lineTo(190, 770);
    context.fill();
    context.fillStyle = "#c7d3e4";
    context.fillRect(756, 500, 14, 130);
    context.fillStyle = "#121a28";
    context.fillRect(0, 780, 700, 180);
  });
}

function awning(color: string) {
  const stripes = painted(512, 64, (context, width, height) => {
    for (let stripe = 0; stripe < 12; stripe += 1) {
      context.fillStyle = stripe % 2 ? "#e9edf3" : color;
      context.fillRect((stripe * width) / 12, 0, width / 12 + 1, height);
    }
  });
  const cloth = new Mesh(
    new PlaneGeometry(SHOP.width + 0.8, 3, 24, 3),
    new MeshBasicMaterial({ map: stripes, color: new Color(0.62, 0.62, 0.66) }),
  );
  const position = cloth.geometry.getAttribute("position");
  for (let index = 0; index < position.count; index += 1) {
    const down = 0.5 - position.getY(index) / 3;
    // The lower edge hangs in scallops.
    const scallop = down === 1 ? Math.abs(Math.sin((position.getX(index) / (SHOP.width + 0.8)) * Math.PI * 12)) * 0.3 : 0;
    position.setXYZ(index, position.getX(index), -down * 1.7 - scallop, 0.1 + down * 2.3);
  }
  cloth.position.set(0, SHOP.height - 0.1, 0);
  return cloth;
}

function shop(name: Product, kind: string, color: string, family: string, seed: number) {
  const group = new Group();
  const walls = new Mesh(
    mergeGeometries([
      new BoxGeometry(SHOP.width, SHOP.height, SHOP.depth).translate(0, SHOP.height / 2, -SHOP.depth / 2 - 0.05),
      new BoxGeometry(SHOP.width + 0.8, SHOP.fascia, SHOP.depth + 0.8).translate(
        0,
        SHOP.height + SHOP.fascia / 2,
        -SHOP.depth / 2 + 0.3,
      ),
    ]),
    dark(0x18222f),
  );
  const front = new Mesh(
    new PlaneGeometry(SHOP.width, SHOP.height),
    new MeshBasicMaterial({ map: shopFront(DRAWINGS[name], color, seed), color: new Color(1.45, 1.45, 1.45) }),
  );
  front.position.set(0, SHOP.height / 2, 0.02);
  const title = sign(name, color, family, { framed: false, height: 3.1, glow: 1.6 });
  title.scale.setScalar(Math.min(1, (SHOP.width - 0.6) / title.geometry.parameters.width));
  title.position.set(0, SHOP.height + SHOP.fascia * 0.6, 0.76);
  const caption = sign(kind, "#dbe6f3", family, { framed: false, height: 1.15, glow: 0.9 });
  caption.position.set(0, SHOP.height + 0.72, 0.77);
  const edge = new Mesh(
    mergeGeometries([
      new BoxGeometry(SHOP.width + 0.9, 0.13, 0.13).translate(0, SHOP.height + SHOP.fascia, 0.74),
      new BoxGeometry(SHOP.width + 0.9, 0.13, 0.13).translate(0, SHOP.height + 0.05, 0.74),
    ]),
    light(color, 1.8),
  );
  group.add(walls, front, awning(color), title, caption, edge);
  return { group, front };
}

export function shoppingStreet(shared: SharedUniforms, family: string, upright: boolean): Landmark {
  const group = new Group();
  const shops = [
    ...STORE_APPS.map((name) => ({ name, kind: "Store app", color: AMBER })),
    ...SAAS_PRODUCTS.map((name) => ({ name, kind: "SaaS product", color: CYAN })),
    ...CLIENT_PLATFORMS.map((name) => ({ name, kind: "Client platform", color: PINK })),
  ];
  const first = SITE.street.from - 36;
  const spots = shops.flatMap(({ name, kind, color }, index): Spot[] => {
    const side = index % 2 === 0 ? 1 : -1;
    const built = shop(name, kind, color, family, index + 3);
    // Smaller and closer to the road where the screen is narrow.
    built.group.scale.setScalar(upright ? 0.8 : 1);
    built.group.position.set(side * (upright ? 12 : 14.6), 0, first - index * 19);
    // Every front turns towards the visitor who comes down the road.
    built.group.rotation.y = -side * (upright ? 0.9 : 0.72);
    group.add(built.group);
    const slug = PAGES[name];
    return slug ? [{ object: built.group, label: `Open ${name}`, slug }] : [];
  });

  const gate = toolGate(shared, family, upright);
  group.add(gate.group);
  return { group, spots: [...spots, ...(gate.spots ?? [])], update: gate.update };
}
