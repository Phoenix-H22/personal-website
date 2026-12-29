import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { CONTRIBUTIONS } from "@/content/year-2026";
import { CONTRIBUTION_DAYS } from "@/content/year-2026-days";
import type { Landmark } from "@/lib/year-2026/city/landmarks";
import { WEEKS, placeOfDay, weeksBuilt } from "@/lib/year-2026/city/live";
import { SITE } from "@/lib/year-2026/city/plan";
import { dark, light } from "@/lib/year-2026/city/shapes";
import { sign } from "@/lib/year-2026/city/signs";
import { clamp01, mix, smooth } from "@/lib/year-2026/random";

/**
 * A year on GitHub as a tower: every floor is a week, every window a day. The
 * more happened on a day, the brighter its window.
 */

const FLOOR = 2.05;
const LOBBY = 8.2;
const TOP = LOBBY + WEEKS * FLOOR;
const BODY = { width: 21, depth: 16 };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LIT = "#58f08d";

const dayName = new Intl.DateTimeFormat("en", { day: "numeric", month: "long", timeZone: "UTC" });
const dateOf = (day: number) => new Date(Date.UTC(2026, 0, day + 1));

/** The three walls a visitor can see, each with the same seven days on a floor. */
const WALLS = [
  { turn: 0, out: BODY.depth / 2, pitch: 2.7, width: 2.25 },
  { turn: -Math.PI / 2, out: BODY.width / 2, pitch: 2.05, width: 1.7 },
  { turn: Math.PI / 2, out: BODY.width / 2, pitch: 2.05, width: 1.7 },
];

const DARK_PANE = new Color(0.012, 0.03, 0.034);
const QUIET = new Color("#0f6b43").multiplyScalar(0.5);
const BUSY = new Color("#35dc74").multiplyScalar(1.05);
const BUSIEST = new Color("#d3ffe0").multiplyScalar(1.9);

/** A few very busy days would leave all the others dark, so the scale is logarithmic. */
function paneColor(count: number): Color {
  if (count === 0) return DARK_PANE;
  const share = Math.log1p(count) / Math.log1p(Math.max(...CONTRIBUTION_DAYS));
  return share < 0.72
    ? QUIET.clone().lerp(BUSY, share / 0.72)
    : BUSY.clone().lerp(BUSIEST, (share - 0.72) / 0.28);
}

export function contributionTower(family: string): Landmark {
  const group = new Group();
  group.position.set(SITE.github.x, 0, SITE.github.z);
  group.rotation.y = -0.3;

  const steel = dark(0x0c1722);
  const crown = TOP + 1.2;
  group.add(
    new Mesh(
      mergeGeometries([
        new BoxGeometry(BODY.width, crown, BODY.depth).translate(0, crown / 2, 0),
        new BoxGeometry(BODY.width - 6, 5, BODY.depth - 5).translate(0, crown + 2.5, 0),
        new BoxGeometry(0.5, 24, 0.5).translate(0, crown + 16, -2),
        // The frame that carries the number on the roof.
        new BoxGeometry(BODY.width + 5, 0.3, 0.3).translate(0, crown + 1.6, BODY.depth / 2 - 0.6),
        ...[-9, -3, 3, 9].map((x) => new BoxGeometry(0.25, 7.5, 0.25).translate(x, crown + 3.7, BODY.depth / 2 - 0.9)),
      ]),
      steel,
    ),
  );

  // The entrance, so the tower stands on a street and not on a table.
  const lobby = new Mesh(
    mergeGeometries([
      new PlaneGeometry(BODY.width - 2.4, LOBBY - 3.4).translate(0, (LOBBY - 3.4) / 2 + 0.3, BODY.depth / 2 + 0.05),
      new PlaneGeometry(BODY.depth - 2.4, LOBBY - 3.4)
        .rotateY(-Math.PI / 2)
        .translate(-BODY.width / 2 - 0.05, (LOBBY - 3.4) / 2 + 0.3, 0),
    ]),
    light(0xffd9a0, 0.62),
  );
  const posts = new Mesh(
    mergeGeometries(
      [-7.2, -3.6, 0, 3.6, 7.2].map((x) => new BoxGeometry(0.4, LOBBY - 3, 0.5).translate(x, (LOBBY - 3) / 2, BODY.depth / 2 + 0.15)),
    ),
    steel,
  );
  const canopy = new Mesh(new BoxGeometry(BODY.width + 1.6, 0.35, 3).translate(0, LOBBY - 2.7, BODY.depth / 2 + 1), light(LIT, 1.15));
  group.add(lobby, posts, canopy);

  const count = CONTRIBUTION_DAYS.length;
  const panes = WALLS.map(({ turn, out, pitch, width }) => {
    const mesh = new InstancedMesh(new PlaneGeometry(width, FLOOR * 0.72), new MeshBasicMaterial(), count);
    const wall = new Matrix4().makeRotationY(turn);
    const matrix = new Matrix4();
    CONTRIBUTION_DAYS.forEach((_, day) => {
      const { week, weekday } = placeOfDay(day);
      matrix.makeTranslation((weekday - 3) * pitch, LOBBY + (week + 0.5) * FLOOR, out + 0.06);
      mesh.setMatrixAt(day, matrix.premultiply(wall));
      mesh.setColorAt(day, DARK_PANE);
    });
    // Never drawn: it only catches the mouse, without the gaps between the windows.
    const cells = new InstancedMesh(new PlaneGeometry(pitch, FLOOR), mesh.material, count);
    cells.instanceMatrix = mesh.instanceMatrix;
    cells.computeBoundingSphere();
    cells.visible = false;
    group.add(mesh, cells);
    return { mesh, cells };
  });
  const colors = CONTRIBUTION_DAYS.map(paneColor);

  // A thin belt and a name where a month begins.
  const belt = mergeGeometries([
    new BoxGeometry(BODY.width + 0.5, 0.13, 0.13).translate(0, 0, BODY.depth / 2 + 0.18),
    new BoxGeometry(0.13, 0.13, BODY.depth + 0.5).translate(-BODY.width / 2 - 0.18, 0, 0),
    new BoxGeometry(0.13, 0.13, BODY.depth + 0.5).translate(BODY.width / 2 + 0.18, 0, 0),
  ]);
  const months = MONTHS.map((name, month) => {
    const { week } = placeOfDay(Math.round((Date.UTC(2026, month, 1) - Date.UTC(2026, 0, 1)) / 86_400_000));
    const y = LOBBY + week * FLOOR;
    const line = new Mesh(belt, light(LIT, 1));
    line.position.y = y;
    const title = sign(name, "#dffbe9", family, { framed: false, height: 3.1, glow: 1.2 });
    title.position.set(-BODY.width / 2 - 1.1 - title.geometry.parameters.width / 2, y + 1.5, BODY.depth / 2);
    group.add(line, title);
    return { week, line, title };
  });

  // The floor that is being lit.
  const lift = new Mesh(
    mergeGeometries([
      new BoxGeometry(BODY.width + 1.6, 0.34, 0.34).translate(0, 0, BODY.depth / 2 + 0.7),
      new BoxGeometry(BODY.width + 1.6, 0.34, 0.34).translate(0, 0, -BODY.depth / 2 - 0.7),
      new BoxGeometry(0.34, 0.34, BODY.depth + 1.6).translate(-BODY.width / 2 - 0.7, 0, 0),
      new BoxGeometry(0.34, 0.34, BODY.depth + 1.6).translate(BODY.width / 2 + 0.7, 0, 0),
    ]),
    light("#d9ffe6", 2.4),
  );
  const total = sign(CONTRIBUTIONS.toLocaleString("en"), LIT, family, { framed: false, height: 10.5, glow: 1.7 });
  total.position.set(0, crown + 7, BODY.depth / 2 - 0.2);
  const beacon = new Mesh(new CylinderGeometry(0.6, 0.6, 1.4, 8).translate(0, crown + 28.4, -2), light("#ffffff", 1));
  group.add(lift, total, beacon);

  const color = new Color();
  let shown = -1;
  return {
    group,
    fading: months.map(({ title }) => title),
    spots: panes.map(({ cells }) => ({
      object: cells,
      reach: 260,
      label: (day: number) => {
        const contributions = CONTRIBUTION_DAYS[day];
        return `${dayName.format(dateOf(day))}: ${contributions.toLocaleString("en")} contribution${contributions === 1 ? "" : "s"}`;
      },
    })),
    update: (local, time) => {
      const built = weeksBuilt(local);
      if (built !== shown) {
        for (let day = 0; day < count; day += 1) {
          // Each floor lights up from Sunday to Saturday.
          const { week, weekday } = placeOfDay(day);
          const age = built - week - weekday / 7;
          const on = clamp01(age * 3);
          color.copy(DARK_PANE).lerp(colors[day], on);
          // Bright at first, then calm.
          if (CONTRIBUTION_DAYS[day] > 0) color.multiplyScalar(1 + on * 1.1 * (1 - smooth(0.2, 3.4, age)) * (built < WEEKS ? 1 : 0));
          panes.forEach(({ mesh }) => mesh.setColorAt(day, color));
        }
        panes.forEach(({ mesh }) => (mesh.instanceColor!.needsUpdate = true));
        months.forEach(({ week, line, title }) => {
          const on = smooth(-0.6, 0.4, built - week);
          line.material.color.set(LIT).multiplyScalar(mix(0.05, 0.85, on));
          title.userData.strength = mix(0.16, 1, on);
        });
        shown = built;
      }
      lift.visible = built > 0 && built < WEEKS;
      lift.position.y = LOBBY + built * FLOOR;
      const done = smooth(WEEKS - 0.5, WEEKS, built);
      total.material.opacity = done;
      total.material.color.setScalar(1.7 + done * Math.max(0, Math.sin(time * 1.6)) * 0.35);
      beacon.material.color.setScalar(0.3 + done * (1.4 + Math.sin(time * 3) * 1.1));
    },
  };
}
