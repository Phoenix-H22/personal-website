import { CanvasTexture, SRGBColorSpace } from "three";

import { EVALS } from "@/content/year-2026";
import { mix, seededRandom, smooth } from "@/lib/year-2026/random";

/**
 * What the two agents show on their towers. The talk on both is an example,
 * written for this page, and says so. The score is the real one.
 *
 * On an upright screen the towers are far smaller, so there everything is drawn
 * larger, and less is said.
 */

export const SCREEN = { width: 21, height: 30 };
/** Pixels across the picture. What is drawn on it measures in shares of `Page`. */
const PIXELS = 720;

interface Page {
  width: number;
  height: number;
  close: boolean;
}

const pageOf = (close: boolean): Page => {
  const width = close ? 452 : 640;
  return { width, height: Math.round((width * SCREEN.height) / SCREEN.width), close };
};

const HEADER = 108;
const EDGE = 28;

type Brush = CanvasRenderingContext2D;

function rounded(brush: Brush, x: number, y: number, width: number, height: number, radius: number | number[], color: string) {
  brush.fillStyle = color;
  brush.beginPath();
  brush.roundRect(x, y, width, height, radius);
  brush.fill();
}

function disc(brush: Brush, x: number, y: number, radius: number, color: string) {
  brush.fillStyle = color;
  brush.beginPath();
  brush.arc(x, y, radius, 0, Math.PI * 2);
  brush.fill();
}

function line(brush: Brush, points: readonly (readonly [number, number])[], color: string, thickness: number) {
  brush.strokeStyle = color;
  brush.lineWidth = thickness;
  brush.lineCap = "round";
  brush.lineJoin = "round";
  brush.beginPath();
  points.forEach(([x, y], index) => (index ? brush.lineTo(x, y) : brush.moveTo(x, y)));
  brush.stroke();
}

function write(brush: Brush, text: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "left") {
  brush.font = font;
  brush.fillStyle = color;
  brush.textAlign = align;
  brush.textBaseline = "alphabetic";
  brush.fillText(text, x, y);
}

function wrap(brush: Brush, text: string, font: string, width: number): string[] {
  brush.font = font;
  const lines: string[] = [];
  let current = "";
  for (const word of text.split(" ")) {
    const longer = current ? `${current} ${word}` : word;
    if (current && brush.measureText(longer).width > width) {
      lines.push(current);
      current = word;
    } else current = longer;
  }
  return [...lines, current];
}

const tickAt = (x: number, y: number, size: number) =>
  [
    [x - size * 0.5, y],
    [x - size * 0.12, y + size * 0.36],
    [x + size * 0.52, y - size * 0.38],
  ] as const;

function softShadow(brush: Brush, paint: () => void) {
  brush.shadowColor = "rgba(15, 30, 40, 0.22)";
  brush.shadowBlur = 5;
  brush.shadowOffsetY = 2;
  paint();
  brush.shadowColor = "transparent";
}

// ---- A sale on WhatsApp ---------------------------------------------------------

const CHAT = { text: 37, line: 48 };

interface Message {
  text: string;
  /** This is the phone of the customer, so the green side is theirs. */
  mine: boolean;
  time: string;
}

const SALE: readonly Message[] = [
  { text: "Do you have a shop system?", mine: true, time: "5:02" },
  { text: "Yes! How many will use it?", mine: false, time: "5:02" },
  { text: "About 12", mine: true, time: "5:03" },
  { text: "Want a demo on Sunday?", mine: false, time: "5:03" },
  { text: "Yes, perfect", mine: true, time: "5:04" },
  { text: "Done. See you Sunday!", mine: false, time: "5:04" },
];
const SHORT_SALE: readonly Message[] = [
  { text: "Can I see it live?", mine: true, time: "5:03" },
  { text: "Sure. Is Sunday ok?", mine: false, time: "5:03" },
  { text: "Yes, perfect", mine: true, time: "5:04" },
];
const saleOn = (close: boolean) => (close ? SHORT_SALE : SALE);

/** The time stands on the last line of a message, or under it when there is no room. */
function drawMessage(brush: Brush, page: Page, { text, mine, time }: Message, y: number, family: string): number {
  const font = `450 ${CHAT.text}px ${family}`;
  const widest = page.width - 100;
  const lines = wrap(brush, text, font, widest);
  const widths = lines.map((part) => brush.measureText(part).width);
  const stamp = mine ? 124 : 88;
  const last = widths[widths.length - 1];
  const under = last + stamp > widest;
  const width = Math.max(...widths, under ? stamp : last + stamp) + 48;
  const height = lines.length * CHAT.line + 28 + (under ? 24 : 0);
  const x = mine ? page.width - EDGE - width : EDGE;
  const color = mine ? "#d3f8c8" : "#ffffff";
  softShadow(brush, () => {
    rounded(brush, x, y, width, height, mine ? [20, 4, 20, 20] : [4, 20, 20, 20], color);
    const tip = mine ? x + width : x;
    const way = mine ? 1 : -1;
    brush.beginPath();
    brush.moveTo(tip - way * 4, y);
    brush.lineTo(tip + way * 15, y);
    brush.lineTo(tip - way * 4, y + 22);
    brush.fill();
  });
  lines.forEach((part, index) => write(brush, part, x + 24, y + 49 + index * CHAT.line, font, "#10191e"));
  const right = x + width - 20;
  write(brush, time, mine ? right - 36 : right, y + height - 17, `450 25px ${family}`, "#5f6f76", "right");
  if (mine) {
    line(brush, tickAt(right - 20, y + height - 25, 17), "#1c9fdc", 3.4);
    line(brush, tickAt(right - 9, y + height - 25, 17), "#1c9fdc", 3.4);
  }
  return height;
}

/** The faint drawings behind every chat. */
function wallpaper(brush: Brush, { width, height }: Page) {
  brush.fillStyle = "#ece3d8";
  brush.fillRect(0, 0, width, height);
  const random = seededRandom(8);
  for (let y = 0; y < height; y += 62) {
    for (let x = (y / 62) % 2 ? 31 : 0; x < width; x += 62) {
      brush.save();
      brush.translate(x + 20 + random() * 14, y + 20 + random() * 14);
      brush.rotate(random() * 3);
      brush.strokeStyle = "rgba(120, 98, 74, 0.13)";
      brush.lineWidth = 2.6;
      brush.beginPath();
      const kind = random();
      if (kind < 0.33) brush.arc(0, 0, 11, 0, Math.PI * 2);
      else if (kind < 0.66) brush.roundRect(-12, -8, 24, 16, 4);
      else {
        brush.moveTo(-12, 8);
        brush.quadraticCurveTo(0, -20, 12, 8);
        brush.closePath();
      }
      brush.stroke();
      brush.restore();
    }
  }
}

function robot(brush: Brush, x: number, y: number, ground: string) {
  disc(brush, x, y, 34, ground);
  line(brush, [[x, y - 22], [x, y - 14]], "#ffffff", 4);
  rounded(brush, x - 20, y - 14, 40, 29, 9, "#ffffff");
  disc(brush, x - 8, y, 4.5, ground);
  disc(brush, x + 8, y, 4.5, ground);
}

/** The small label over both talks. */
const EXAMPLE = "Example";

function drawSale(brush: Brush, page: Page, said: number, family: string) {
  const { width, height } = page;
  const sale = saleOn(page.close);
  wallpaper(brush, page);
  brush.fillStyle = "#04705f";
  brush.fillRect(0, 0, width, HEADER);
  line(brush, [[42, 36], [26, 54], [42, 72]], "#ffffff", 5);
  robot(brush, 100, 54, "#23bd62");
  write(brush, "Sales agent", 152, 52, `600 38px ${family}`, "#ffffff");
  const answering = said < sale.length && !sale[said].mine;
  write(brush, answering ? "typing..." : "online", 152, 87, `450 27px ${family}`, "#c9efe2");
  for (const dot of [-14, 0, 14]) disc(brush, width - 40, 54 + dot, 4.5, "#ffffff");

  let y = HEADER + 24;
  brush.font = `500 26px ${family}`;
  softShadow(brush, () => rounded(brush, width / 2 - 70, y, 140, 42, 12, "#ffffff"));
  write(brush, EXAMPLE, width / 2, y + 30, `500 26px ${family}`, "#52636b", "center");
  y += 62;
  for (const message of sale.slice(0, said)) y += drawMessage(brush, page, message, y, family) + 14;

  softShadow(brush, () => rounded(brush, 20, height - 92, width - 130, 72, 36, "#ffffff"));
  write(brush, "Message", 56, height - 43, `450 34px ${family}`, "#71828a");
  disc(brush, width - 56, height - 56, 37, "#23a45b");
  brush.fillStyle = "#ffffff";
  brush.beginPath();
  brush.moveTo(width - 71, height - 74);
  brush.lineTo(width - 35, height - 56);
  brush.lineTo(width - 71, height - 38);
  brush.lineTo(width - 64, height - 56);
  brush.fill();
}

// ---- A hard question for the ERP agent --------------------------------------------

const { total: HARD_QUESTIONS } = EVALS.whyAfter;

/** The order in which answers turn right, so they light up all over the row. */
const ORDER = (() => {
  const random = seededRandom(15);
  return Array.from({ length: HARD_QUESTIONS }, (_, index) => ({ index, key: random() }))
    .sort((a, b) => a.key - b.key)
    .map(({ index }) => index);
})();

const INK = "#132433";
const TEAL = "#0b8f82";

function drawErp(brush: Brush, { width, height, close }: Page, passed: number, family: string) {
  brush.fillStyle = "#edf3f5";
  brush.fillRect(0, 0, width, height);
  brush.fillStyle = "#ffffff";
  brush.fillRect(0, 0, width, HEADER);
  brush.fillStyle = "#d3dfe4";
  brush.fillRect(0, HEADER - 2, width, 2);
  // Three bars on a line: a set of books.
  rounded(brush, EDGE, 22, 64, 64, 16, TEAL);
  [18, 36, 27].forEach((tall, index) => rounded(brush, EDGE + 14 + index * 14, 68 - tall, 9, tall, 2, "#ffffff"));
  write(brush, "Ask the ERP", 112, 67, `600 40px ${family}`, INK);
  if (!close) write(brush, EXAMPLE, width - EDGE, 65, `450 28px ${family}`, "#5a6f7b", "right");

  const boardHeight = close ? 168 : 216;
  const board = height - boardHeight;
  const font = `450 ${close ? 38 : 42}px ${family}`;
  const pitchOfLines = close ? 46 : 56;
  let y = HEADER + (close ? 18 : 28);
  const question = close ? "Why does this fail?" : "Why is this failing for me?";
  const bubble = close ? 66 : 78;
  brush.font = font;
  const asked = brush.measureText(question).width + 48;
  rounded(brush, width - EDGE - asked, y, asked, bubble, [20, 20, 4, 20], TEAL);
  write(brush, question, width - EDGE - asked + 24, y + bubble * 0.66, font, "#ffffff");
  y += bubble + (close ? 14 : 24);

  const card = board - (close ? 16 : 28) - y;
  softShadow(brush, () => rounded(brush, EDGE, y, width - EDGE * 2, card, [4, 20, 20, 20], "#ffffff"));
  const left = EDGE + (close ? 20 : 26);
  const inner = width - left * 2;
  const found = passed > 6;
  const alarm = close ? y + 18 : y + 76;
  if (!close) {
    write(brush, found ? "Found in your error log" : "Reading your error log...", left, y + 50, `600 32px ${family}`, "#48606e");
  }
  if (found) {
    const tall = close ? 64 : 82;
    const middle = alarm + tall / 2;
    rounded(brush, left, alarm, inner, tall, 12, "#fde6e4");
    disc(brush, left + 34, middle, 18, "#c93a34");
    line(brush, [[left + 34, middle - 9], [left + 34, middle + 1]], "#ffffff", 4.5);
    disc(brush, left + 34, middle + 9, 2.8, "#ffffff");
    write(brush, "Invoice not saved", left + 64, middle + 13, `550 ${close ? 32 : 40}px ${family}`, "#8f211d");
    const answer = close ? "Add the customer's tax number." : "This customer has no tax number. Add it, then save again.";
    wrap(brush, answer, font, inner).forEach((part, index) =>
      write(brush, part, left, alarm + tall + (close ? 52 : 64) + index * pitchOfLines, font, INK),
    );
  } else {
    (close ? [0.92, 0.7, 0.84] : [0.92, 0.7, 0.84, 0.5]).forEach((share, index) =>
      rounded(brush, left, alarm + 8 + index * 52, inner * share, 24, 12, "#dde7eb"),
    );
  }

  brush.fillStyle = "#ffffff";
  brush.fillRect(0, board, width, boardHeight);
  brush.fillStyle = "#d3dfe4";
  brush.fillRect(0, board, width, 2);
  write(brush, close ? "Score" : "Hard questions", EDGE, board + 58, `600 36px ${family}`, INK);
  write(brush, `${passed} of ${HARD_QUESTIONS}`, width - EDGE, board + 59, `700 42px ${family}`, TEAL, "right");
  const gap = close ? 4 : 6;
  const pitch = (width - EDGE * 2 + gap) / HARD_QUESTIONS;
  const tile = close ? 64 : 88;
  const row = board + (close ? 82 : 94);
  ORDER.forEach((place, index) => {
    const x = EDGE + place * pitch;
    const middle = x + (pitch - gap) / 2;
    const centre = row + tile / 2;
    const right = index < passed;
    const reach = close ? 5 : 7;
    rounded(brush, x, row, pitch - gap, tile, close ? 5 : 8, right ? TEAL : "#f3c4c0");
    if (right) return line(brush, tickAt(middle, centre, close ? 13 : 19), "#ffffff", close ? 3.6 : 4.5);
    line(brush, [[middle - reach, centre - reach], [middle + reach, centre + reach]], "#a52a25", close ? 3.6 : 4.5);
    line(brush, [[middle - reach, centre + reach], [middle + reach, centre - reach]], "#a52a25", close ? 3.6 : 4.5);
  });
}

// ---- Both -----------------------------------------------------------------------

/** What makes it a large display on a wall: rows of lamps, darker edges, and the sky in its glass. */
function throughGlass(brush: Brush, { width, height }: Page) {
  brush.fillStyle = "rgba(12, 24, 34, 0.07)";
  for (let y = 0; y < height; y += 4) brush.fillRect(0, y, width, 1.4);
  const edges = brush.createRadialGradient(width / 2, height * 0.46, width * 0.42, width / 2, height / 2, height * 0.66);
  edges.addColorStop(0, "rgba(8, 18, 30, 0)");
  edges.addColorStop(1, "rgba(8, 18, 30, 0.34)");
  brush.fillStyle = edges;
  brush.fillRect(0, 0, width, height);
  const sky = brush.createLinearGradient(0, 0, width, height * 0.5);
  sky.addColorStop(0, "rgba(180, 210, 255, 0.16)");
  sky.addColorStop(0.42, "rgba(180, 210, 255, 0.05)");
  sky.addColorStop(0.43, "rgba(180, 210, 255, 0)");
  brush.fillStyle = sky;
  brush.fillRect(0, 0, width, height);
}

/** A screen that is only painted again when what it shows has changed. */
function screen(close: boolean, draw: (brush: Brush, page: Page, state: number) => void) {
  const page = pageOf(close);
  const canvas = document.createElement("canvas");
  canvas.width = PIXELS;
  canvas.height = Math.round((PIXELS * SCREEN.height) / SCREEN.width);
  const brush = canvas.getContext("2d")!;
  brush.scale(PIXELS / page.width, PIXELS / page.width);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  let shown = -1;
  return {
    texture,
    show: (state: number) => {
      if (state === shown) return;
      shown = state;
      draw(brush, page, state);
      throughGlass(brush, page);
      texture.needsUpdate = true;
    },
  };
}

export const erpScreen = (family: string, close: boolean) =>
  screen(close, (brush, page, passed) => drawErp(brush, page, passed, family));

export function saleScreen(family: string, close: boolean) {
  const { texture, show } = screen(close, (brush, page, said) => drawSale(brush, page, said, family));
  const last = saleOn(close).length;
  // An upright screen only sees this tower in the second half of the visit.
  const [from, to] = close ? [0.42, 0.6] : [0.04, 0.46];
  /** `local` is how far the visitor is through the section about the agents. */
  return { texture, show: (local: number) => show(Math.round(mix(1, last, smooth(from, to, local)))) };
}
