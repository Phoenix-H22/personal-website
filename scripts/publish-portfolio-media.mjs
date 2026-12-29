/**
 * Builds the project pictures the site shows: `card.webp` (16:9) and
 * `thumb.webp` (16:10) for every project, small logo files, and the manifest.
 *
 * Pictures are cropped from the full-size originals, which stay out of Git, or
 * drawn here as a plain SVG. The originals are read from `PORTFOLIO_ORIGINALS`,
 * by default the private folder of the main checkout. Numbers inside a
 * screenshot are never edited: crop around them.
 *
 *   node scripts/publish-portfolio-media.mjs                  build everything
 *   node scripts/publish-portfolio-media.mjs --manifest-only  refresh the manifest
 *
 * `screen-home-ar.webp` was exported once from the app's marketing assets.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import sharp from "sharp";

export const ROOT = path.resolve(import.meta.dirname, "..");
export const PUBLIC_PROJECTS = path.join(ROOT, "public", "portfolio", "projects");
const ORIGINALS =
  process.env.PORTFOLIO_ORIGINALS ??
  path.join(ROOT, "..", "personal-website", ".portfolio-private");
const PUBLIC_IMAGES = path.join(ROOT, "public", "images");
const MANIFEST_OUT = path.join(
  ROOT,
  "src/lib/portfolio/projects/data/public-media-manifest.json",
);

const CARD = { width: 1600, height: 900, maxBytes: 260 * 1024 };
const THUMB = { width: 640, height: 400, maxBytes: 70 * 1024 };
const LOGO_EDGE = 128;
const LOGOS = [
  "autopay-logo.png",
  "LogoAPpICon2.png",
  "nabd-logo-new.png",
  "companies/kayanac.webp",
  "companies/klliq.jpg",
  "companies/mohssilh.png",
  "companies/phoenix-techs.png",
  "companies/theqah.webp",
  "companies/tjar.png",
  "education/stem-obour.png",
  "education/uscElsadat.png",
];

/** Hex copies of the tokens in `src/styles/concept-v3/theme.css`. */
export const COLOR = {
  deep: "#06101a",
  surface: "#0a121c",
  raised: "#0e1926",
  high: "#142235",
  control: "#5b6f85",
  primary: "#f3f7fb",
  secondary: "#a8b6c8",
  accent: "#31e6d0",
  onAccent: "#03110f",
};

/* -------------------------------------------------------------------------- */
/* Text and icons                                                             */
/* -------------------------------------------------------------------------- */

const GEIST = path.join(
  ROOT,
  "node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf",
);

/** Registers Geist, the site's typeface, for all SVG text drawn afterwards. */
export async function loadFont() {
  if (!fs.existsSync(GEIST)) throw new Error("Geist is missing: run npm install first");
  await sharp({ text: { text: "x", font: "Geist 12", fontfile: GEIST } }).png().toBuffer();
}

export function escapeXml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** One line of Geist. Only the regular cut ships, so weight is a thin outline. */
export function textLine(value, { x, y, size, fill = COLOR.primary, anchor = "start", bold = false }) {
  const weight = bold ? ` stroke="${fill}" stroke-width="${(size * 0.026).toFixed(2)}"` : "";
  const tracking = bold ? ` letter-spacing="${(-size * 0.02).toFixed(2)}"` : "";
  return `<text x="${x}" y="${y}" font-family="Geist" font-size="${size}" text-anchor="${anchor}" fill="${fill}"${weight}${tracking}>${escapeXml(value)}</text>`;
}

const iconCache = new Map();

/** Lucide icon nodes, the same set the site uses. */
async function loadIcons(names) {
  for (const name of names) {
    if (iconCache.has(name)) continue;
    const file = path.join(ROOT, "node_modules/lucide-react/dist/esm/icons", `${name}.mjs`);
    const { __iconNode: nodes } = await import(pathToFileURL(file).href);
    const markup = nodes
      .map(([tag, attributes]) => {
        const list = Object.entries(attributes)
          .filter(([key]) => key !== "key")
          .map(([key, value]) => `${key}="${value}"`);
        return `<${tag} ${list.join(" ")}/>`;
      })
      .join("");
    iconCache.set(name, markup);
  }
}

function icon(name, cx, cy, size, stroke = COLOR.primary, strokeWidth = 1.75) {
  const scale = size / 24;
  return `<g transform="translate(${cx - size / 2} ${cy - size / 2}) scale(${scale})" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${iconCache.get(name)}</g>`;
}

/* -------------------------------------------------------------------------- */
/* Drawing parts                                                              */
/* -------------------------------------------------------------------------- */

function svg(width, height, body, background = COLOR.surface) {
  const fill = background
    ? `<rect width="${width}" height="${height}" fill="${background}"/>`
    : "";
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${fill}${body}</svg>`,
  );
}

function signal(d, width = 6) {
  return `<path d="${d}" fill="none" stroke="${COLOR.accent}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/** A step: icon tile with up to two centred lines of text under it. */
function step({ x, y, name, lines, active = false, size = 148 }) {
  const fill = active ? COLOR.accent : COLOR.raised;
  const stroke = active ? COLOR.accent : COLOR.control;
  const label = lines
    .map((line, index) =>
      textLine(line, { x, y: y + size / 2 + 58 + index * 48, size: 42, anchor: "middle" }),
    )
    .join("");
  return `<rect x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}" rx="28" fill="${fill}" stroke="${stroke}" stroke-width="3"/>${icon(name, x, y, size * 0.48, active ? COLOR.onAccent : COLOR.primary)}${label}`;
}

/** Vending machine front, 600 x 660 at scale 1. One cell is lit and drops to the tray. */
function machine(x, y, scale = 1, label = "") {
  const cells = [];
  const icons = ["pill", "pill-bottle", "tablets", "package"];
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 4; column += 1) {
      const lit = row === 1 && column === 1;
      const cx = 36 + column * 134;
      const cy = 36 + row * 140;
      cells.push(
        `<rect x="${cx}" y="${cy}" width="126" height="126" rx="14" fill="${lit ? COLOR.accent : COLOR.high}"/>`,
      );
      // The cell under the lit one stays empty so the drop line reads clearly.
      if (row === 2 && column === 1) continue;
      cells.push(
        icon(
          icons[(row * 3 + column) % icons.length],
          cx + 63,
          cy + 63,
          58,
          lit ? COLOR.onAccent : COLOR.control,
        ),
      );
    }
  }
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <rect width="600" height="660" rx="32" fill="${COLOR.raised}" stroke="${COLOR.control}" stroke-width="3"/>
    ${cells.join("")}
    <rect x="36" y="474" width="528" height="150" rx="18" fill="${COLOR.surface}" stroke="${COLOR.control}" stroke-width="3"/>
    ${signal("M233 302 V494")}
    ${icon("package-check", 233, 551, 84, COLOR.accent)}
    ${label ? textLine(label, { x: 300, y: 565, size: 42 }) : ""}
  </g>`;
}

/** Self-service kiosk, 400 x 700 at scale 1. */
function kiosk(x, y, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <rect width="400" height="640" rx="36" fill="${COLOR.raised}" stroke="${COLOR.control}" stroke-width="3"/>
    <rect x="32" y="32" width="336" height="330" rx="18" fill="${COLOR.high}"/>
    ${icon("card-sim", 200, 197, 190, COLOR.accent, 1.5)}
    <rect x="32" y="394" width="156" height="130" rx="16" fill="${COLOR.surface}"/>
    ${icon("id-card", 110, 459, 72, COLOR.secondary)}
    <rect x="212" y="394" width="156" height="130" rx="16" fill="${COLOR.surface}"/>
    ${icon("credit-card", 290, 459, 72, COLOR.secondary)}
    <rect x="110" y="564" width="180" height="16" rx="8" fill="${COLOR.accent}"/>
    <rect x="70" y="640" width="260" height="60" fill="${COLOR.high}"/>
  </g>`;
}

/** Document page, 360 x 480 at scale 1: either a scan or finished text. */
function page(x, y, scale, kind) {
  const line = (top, width, color) =>
    `<rect x="44" y="${top}" width="${width}" height="16" rx="8" fill="${color}"/>`;
  const body =
    kind === "scan"
      ? `${line(56, 200, COLOR.control)}${line(92, 260, COLOR.control)}<rect x="44" y="144" width="272" height="196" rx="14" fill="${COLOR.high}"/>${icon("scan-text", 180, 242, 116, COLOR.accent, 1.5)}${line(376, 272, COLOR.control)}${line(412, 180, COLOR.control)}`
      : [272, 240, 272, 200, 272, 256, 272, 168]
          .map((width, index) =>
            line(56 + index * 47, width, index === 0 ? COLOR.accent : COLOR.secondary),
          )
          .join("");
  return `<g transform="translate(${x} ${y}) scale(${scale})"><rect width="360" height="480" rx="26" fill="${COLOR.raised}" stroke="${COLOR.control}" stroke-width="3"/>${body}</g>`;
}

/** Arabic text. Geist has no Arabic letters, so this uses a Windows font. */
function arabicLine(value, { x, y, size, fill = COLOR.primary }) {
  return `<text x="${x}" y="${y}" font-family="Segoe UI" font-weight="600" font-size="${size}" text-anchor="middle" fill="${fill}">${escapeXml(value)}</text>`;
}

/** An answer: lines of text still being written, and a chart. 640 x 400 at scale 1. */
function answer(x, y, scale = 1) {
  const bars = [150, 196, 172, 226, 118]
    .map((height, index) => {
      const last = index === 4;
      return `<rect x="${44 + index * 58}" y="${340 - height}" width="40" height="${height}" rx="8" fill="${last ? COLOR.accent : COLOR.control}"/>`;
    })
    .join("");
  const lines = [226, 226, 190, 226, 118]
    .map((width, index) => `<rect x="${596 - width}" y="${132 + index * 46}" width="${width}" height="16" rx="8" fill="${COLOR.secondary}"/>`)
    .join("");
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M32 0 H608 A32 32 0 0 1 640 32 V368 A32 32 0 0 1 608 400 H84 L28 446 V400 A32 32 0 0 1 0 368 V32 A32 32 0 0 1 32 0 Z" fill="${COLOR.high}" stroke="${COLOR.control}" stroke-width="3"/>
    ${icon("sparkles", 570, 72, 60, COLOR.accent)}
    ${bars}<path d="M36 340 H330" stroke="${COLOR.control}" stroke-width="4" stroke-linecap="round"/>
    ${lines}<rect x="452" y="304" width="10" height="40" rx="4" fill="${COLOR.accent}"/>
  </g>`;
}

/** NABD's own mark without its dark wordmark, 510 x 280 at scale 1. */
async function nabdMark(width) {
  return sharp(path.join(PUBLIC_IMAGES, "nabd-logo-new.png"))
    .extract({ left: 250, top: 215, width: 510, height: 282 })
    .resize({ width })
    .png()
    .toBuffer();
}

/* -------------------------------------------------------------------------- */
/* Flow drawings                                                              */
/* -------------------------------------------------------------------------- */

const DRAWING_ICONS = [
  "badge-check", "banknote", "card-sim", "clipboard-check", "credit-card", "file-text",
  "hand-heart", "id-card", "list-checks", "megaphone", "message-circle",
  "package", "package-check", "pill", "pill-bottle", "receipt-text", "scan-text", "send",
  "shield-check", "shopping-bag", "signal", "sparkles", "tablets", "users",
];

const DRAWINGS = {
  nabd: {
    async card() {
      const body = `${signal("M300 614 H487")}${signal("M1090 384 C1180 384 1160 268 1276 268")}${signal("M1090 524 C1180 524 1160 604 1276 604")}
        ${step({ x: 226, y: 614, name: "shopping-bag", lines: ["Store event"] })}
        ${textLine("Rules and queue", { x: 774, y: 720, size: 42, anchor: "middle" })}
        ${step({ x: 1350, y: 268, name: "message-circle", lines: ["WhatsApp"] })}
        ${step({ x: 1350, y: 604, name: "send", lines: ["Telegram"] })}`;
      return sharp(svg(1600, 900, body)).composite([
        { input: await nabdMark(660), left: 460, top: 270 },
      ]);
    },
    async emblem(width, height) {
      const mark = Math.round(width * 0.78);
      return sharp(svg(width, height, "")).composite([
        { input: await nabdMark(mark), left: Math.round((width - mark) / 2), top: Math.round(height / 2 - mark * 0.275) },
      ]);
    },
  },
  "wasfaty-smart-vending": {
    async card() {
      const body = `${signal("M260 262 H1080 V382")}${signal("M1100 640 H560")}
        ${step({ x: 240, y: 262, name: "file-text", lines: ["Prescription", "loaded"] })}
        ${step({ x: 640, y: 262, name: "shield-check", lines: ["Authorised"] })}
        ${machine(880, 120, 1, "Dispensed")}
        ${step({ x: 486, y: 640, name: "receipt-text", lines: ["Claim sent"] })}`;
      return sharp(svg(1600, 900, body));
    },
    async emblem(width, height) {
      const scale = (height * 0.86) / 660;
      return sharp(svg(width, height, machine((width - 600 * scale) / 2, height * 0.07, scale)));
    },
  },
  "sim-express": {
    async card() {
      const body = `${signal("M250 250 V640 H1350 V250")}
        ${step({ x: 250, y: 226, name: "list-checks", lines: [] })}
        ${textLine("Choose", { x: 348, y: 216, size: 42 })}${textLine("a package", { x: 348, y: 264, size: 42 })}
        ${step({ x: 250, y: 640, name: "id-card", lines: ["Identity step"] })}
        ${kiosk(600, 100)}
        ${step({ x: 1350, y: 640, name: "signal", lines: ["Activate"] })}
        ${step({ x: 1350, y: 226, name: "card-sim", lines: [], active: true })}
        ${textLine("SIM or eSIM", { x: 1254, y: 240, size: 42, anchor: "end" })}`;
      return sharp(svg(1600, 900, body));
    },
    async emblem(width, height) {
      const scale = (height * 0.88) / 700;
      return sharp(svg(width, height, kiosk((width - 400 * scale) / 2, height * 0.06, scale)));
    },
  },
  "smart-analyst": {
    async card() {
      const question = "لماذا انخفضت مبيعات هذا الشهر؟";
      const body = `${signal("M324 166 H440 V700 H324")}${signal("M324 433 H560")}
        ${step({ x: 250, y: 166, name: "shopping-bag", lines: ["Orders"] })}
        ${step({ x: 250, y: 433, name: "package", lines: ["Products"] })}
        ${step({ x: 250, y: 700, name: "users", lines: ["Customers"] })}
        <rect x="560" y="70" width="920" height="760" rx="36" fill="${COLOR.raised}" stroke="${COLOR.control}" stroke-width="3"/>
        <rect x="750" y="120" width="680" height="108" rx="32" fill="${COLOR.accent}"/>
        ${arabicLine(question, { x: 1090, y: 189, size: 42, fill: COLOR.onAccent })}
        ${answer(620, 292, 1.12)}`;
      return sharp(svg(1600, 900, body));
    },
    async emblem(width, height) {
      const scale = Math.min((width * 0.8) / 640, (height * 0.8) / 446);
      return sharp(
        svg(width, height, answer((width - 640 * scale) / 2, (height - 446 * scale) / 2, scale)),
      );
    },
  },
  "pdf-extractor": {
    async card() {
      const body = `${signal("M480 420 C610 420 570 250 720 250 H880 C1030 250 990 420 1120 420")}${signal("M480 420 C610 420 570 600 720 600 H880 C1030 600 990 420 1120 420")}
        ${page(120, 180, 1, "scan")}${page(1120, 180, 1, "text")}
        ${step({ x: 800, y: 250, name: "file-text", lines: ["Read the text"] })}
        ${step({ x: 800, y: 600, name: "scan-text", lines: ["OCR for scans"] })}
        ${textLine("PDF or Word file", { x: 300, y: 742, size: 42, anchor: "middle" })}
        ${textLine("Clean text", { x: 1300, y: 742, size: 42, anchor: "middle" })}`;
      return sharp(svg(1600, 900, body));
    },
    async emblem(width, height) {
      const portrait = height > width;
      const scale = portrait ? 0.6 : (height * 0.72) / 480;
      const w = 360 * scale;
      const h = 480 * scale;
      const gap = portrait ? 36 : 84;
      const left = (width - 2 * w - gap) / 2;
      const top = (height - h) / 2;
      const mid = height / 2;
      return sharp(
        svg(
          width,
          height,
          `${signal(`M${left + w} ${mid} H${left + w + gap}`)}${page(left, top, scale, "scan")}${page(left + w + gap, top, scale, "text")}`,
        ),
      );
    },
  },
  pinoyaid: {
    async card() {
      const body = `${signal("M270 246 H1330 V630 H535")}
        ${step({ x: 270, y: 246, name: "megaphone", lines: ["Campaign", "submitted"] })}
        ${step({ x: 800, y: 246, name: "clipboard-check", lines: ["Reviewed"] })}
        ${step({ x: 1330, y: 246, name: "badge-check", lines: [] })}
        ${textLine("Published", { x: 1226, y: 378, size: 42, anchor: "end" })}
        ${step({ x: 1065, y: 630, name: "hand-heart", lines: ["Donation paid"], active: true })}
        ${step({ x: 535, y: 630, name: "banknote", lines: ["Withdrawal"] })}`;
      return sharp(svg(1600, 900, body));
    },
    async emblem(width, height) {
      const cx = width / 2;
      const cy = height / 2;
      const size = Math.min(width, height);
      const r = size * 0.36;
      const angle = (index) => ((index * 120 - 90) * Math.PI) / 180;
      const spokes = ["megaphone", "banknote", "badge-check"]
        .map((name, index) => {
          const x = cx + r * 1 * Math.cos(angle(index));
          const y = cy + r * 1 * Math.sin(angle(index));
          return `<circle cx="${x}" cy="${y}" r="${size * 0.1}" fill="${COLOR.raised}" stroke="${COLOR.control}" stroke-width="3"/>${icon(name, x, y, size * 0.1)}`;
        })
        .join("");
      return sharp(
        svg(
          width,
          height,
          `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${COLOR.accent}" stroke-width="6"/><circle cx="${cx}" cy="${cy}" r="${size * 0.19}" fill="${COLOR.accent}"/>${icon("hand-heart", cx, cy, size * 0.2, COLOR.onAccent)}${spokes}`,
        ),
      );
    },
  },
};

/* -------------------------------------------------------------------------- */
/* Crops and frames                                                           */
/* -------------------------------------------------------------------------- */

const source = (slug, name) => path.join(PUBLIC_PROJECTS, slug, name);
const original = (name) => path.join(ORIGINALS, ...name.split("/"));

/** Boxes are `[left, top, width, height]` in source pixels, chosen by eye per picture. */
function crop(input, [left, top, width, height], size) {
  return sharp(input)
    .extract({ left, top, width, height })
    .resize(size.width, size.height, { fit: "cover", kernel: "lanczos3" });
}

/** Crops, scales to a width and rounds the corners. */
async function rounded(input, [left, top, width, height], outWidth, radius) {
  const outHeight = Math.round((height / width) * outWidth);
  const mask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${outWidth}" height="${outHeight}"><rect width="${outWidth}" height="${outHeight}" rx="${radius}" fill="#fff"/></svg>`,
  );
  const data = await sharp(input)
    .extract({ left, top, width, height })
    .resize(outWidth, outHeight, { fit: "fill", kernel: "lanczos3" })
    .ensureAlpha()
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
  return { data, width: outWidth, height: outHeight };
}

/** A phone body around a screen. */
async function phone(input, box, outWidth) {
  const bezel = Math.round(outWidth * 0.028);
  const radius = Math.round(outWidth * 0.1);
  const screen = await rounded(input, box, outWidth - bezel * 2, radius - bezel);
  const height = screen.height + bezel * 2;
  const data = await sharp(
    svg(
      outWidth,
      height,
      `<rect x="1.5" y="1.5" width="${outWidth - 3}" height="${height - 3}" rx="${radius}" fill="#020409" stroke="${COLOR.control}" stroke-width="3"/>`,
      null,
    ),
  )
    .composite([{ input: screen.data, left: bezel, top: bezel }])
    .png()
    .toBuffer();
  return { data, width: outWidth, height };
}

/** Places pieces on a flat canvas; anything past the bottom edge is cut there. */
async function stage(size, pieces, background = COLOR.surface) {
  const layers = [];
  for (const { piece, left, top } of pieces) {
    const height = Math.min(piece.height, size.height - top);
    layers.push({
      input:
        height < piece.height
          ? await sharp(piece.data).extract({ left: 0, top: 0, width: piece.width, height }).png().toBuffer()
          : piece.data,
      left: Math.round(left),
      top: Math.round(top),
    });
  }
  return sharp({
    create: { width: size.width, height: size.height, channels: 3, background },
  }).composite(layers);
}

const centred = (size, piece) => ({
  piece,
  left: (size.width - piece.width) / 2,
  top: (size.height - piece.height) / 2,
});

/**
 * Removes a title printed over a plain backdrop by blending the four edges of
 * its box. For titles on artwork only, never for figures.
 */
async function clearTitles(input, boxes) {
  const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const at = (x, y, channel) => data[(y * info.width + x) * 3 + channel];
  for (const [x0, y0, x1, y1] of boxes) {
    const average = (x, y, channel, horizontal) => {
      let sum = 0;
      for (let offset = -6; offset <= 6; offset += 1) {
        const px = horizontal ? Math.min(x1, Math.max(x0, x + offset)) : x;
        const py = horizontal ? y : Math.min(y1, Math.max(y0, y + offset));
        sum += at(px, py, channel);
      }
      return sum / 13;
    };
    const patch = [];
    for (let y = y0 + 1; y < y1; y += 1) {
      const v = (y - y0) / (y1 - y0);
      for (let x = x0 + 1; x < x1; x += 1) {
        const u = (x - x0) / (x1 - x0);
        for (let channel = 0; channel < 3; channel += 1) {
          const sides = (1 - u) * average(x0, y, channel, false) + u * average(x1, y, channel, false);
          const ends = (1 - v) * average(x, y0, channel, true) + v * average(x, y1, channel, true);
          const corners =
            (1 - u) * (1 - v) * at(x0, y0, channel) + u * (1 - v) * at(x1, y0, channel) +
            (1 - u) * v * at(x0, y1, channel) + u * v * at(x1, y1, channel);
          patch.push(Math.max(0, Math.min(255, Math.round(sides + ends - corners))));
        }
      }
    }
    let index = 0;
    for (let y = y0 + 1; y < y1; y += 1) {
      for (let x = x0 + 1; x < x1; x += 1) {
        for (let channel = 0; channel < 3; channel += 1) {
          data[(y * info.width + x) * 3 + channel] = patch[index];
          index += 1;
        }
      }
    }
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).png().toBuffer();
}

/* Reused pieces */

async function cashlyPhone(language, width) {
  const radius = Math.round(width * 0.077);
  const piece = await rounded(original(`cashly/home-${language}-1320x2868.png`), [181, 707, 958, 1672], width, radius);
  const outline = svg(
    piece.width,
    piece.height,
    `<rect x="1.5" y="1.5" width="${piece.width - 3}" height="${piece.height - 3}" rx="${radius}" fill="none" stroke="${COLOR.control}" stroke-width="3"/>`,
    null,
  );
  return { ...piece, data: await sharp(piece.data).composite([{ input: outline }]).png().toBuffer() };
}

const obourPhone = (width) =>
  phone(source("your-obour-guide", "screen-home-ar.webp"), [0, 0, 1080, 2240], width);

/** The phone and the card, without the dashboard drawn behind them. */
async function alzahabyArt() {
  const cover = original("alzahaby-loyalty-app/approved-cover/cover-final.png");
  const shade = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900">
    <defs>
      <linearGradient id="l" x1="0" x2="1"><stop offset="0" stop-color="#05070b"/><stop offset="1" stop-color="#05070b" stop-opacity="0"/></linearGradient>
      <linearGradient id="b" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#05070b" stop-opacity="0"/><stop offset="1" stop-color="#05070b"/></linearGradient>
      <filter id="s" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.6"/></filter>
    </defs>
    <path d="M1100 0 H1640 V940 H1240 L1172 768 Q1180 757 1184 738 L1263 168 Q1267 116 1228 103 L1100 92 Z" fill="#05070b" filter="url(#s)"/>
    <rect width="500" height="900" fill="#05070b"/><rect x="499" width="90" height="900" fill="url(#l)"/>
    <rect y="740" width="1600" height="70" fill="url(#b)"/><rect y="809" width="1600" height="91" fill="#05070b"/>
  </svg>`);
  const untitled = await clearTitles(cover, [[372, 296, 546, 394]]);
  return sharp(untitled).composite([{ input: shade }]).png().toBuffer();
}

const tawfirPhone = (screen, width, [top, height] = [0, 1722]) =>
  phone(original(`tawfir/source-pack/assets/${screen}.png`), [0, top, 750, height], width);

/** The logo is drawn, so only the wordmark comes from a picture. */
const atlasBrand = () =>
  sharp(original("atlas-med/wordmark-large.png"))
    .composite([
      {
        input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="750" height="750" viewBox="0 0 512 512">
          <rect width="512" height="512" rx="116" fill="#0F5C66"/>
          <ellipse cx="256" cy="438" rx="58" ry="13" fill="#E2A84B"/>
          <path d="M256 424 C206 352 132 292 132 208 A124 124 0 1 1 380 208 C380 292 306 352 256 424 Z" fill="#F5F3EE"/>
          <path d="M168 212 H210 L230 172 L256 254 L280 190 L298 212 H344" fill="none" stroke="#0F5C66" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`),
        left: 456,
        top: 570,
      },
    ])
    .png()
    .toBuffer();

const ridersArt = () =>
  clearTitles(original("riders/cover/riders-cover-approved.png"), [
    [60, 240, 760, 342],
    [60, 342, 996, 434],
    [60, 438, 806, 482],
  ]);

const chocolateArt = () =>
  clearTitles(original("chocolate-smart-vending/cover.png"), [[70, 300, 756, 422]]);

/** Each entry returns a sharp pipeline for the requested size. */
const PICTURES = {
  "warqah-store": {
    card: (size) => crop(original("warqah-store/originals/04-warqah-storefront-large.png"), [0, 0, 2466, 1387], size),
    thumb: (size) => crop(original("warqah-store/originals/04-warqah-storefront-large.png"), [630, 196, 1139, 712], size),
    share: async (size) =>
      stage(size, [centred(size, await rounded(original("warqah-store/originals/04-warqah-storefront-large.png"), [620, 200, 1160, 700], size.width, 0))], "#f6fefa"),
  },
  "smart-lockers-platform": {
    card: (size) => crop(original("smart-lockers/lockersmachineimage.png"), [0, 68, 1448, 814], size),
    thumb: (size) => crop(original("smart-lockers/lockersmachineimage.png"), [160, 84, 1178, 736], size),
    share: (size) => crop(original("smart-lockers/lockersmachineimage.png"), [745, 267, 561, 669], size),
  },
  "autopay-eg": {
    card: (size) => crop(original("autopay-eg/originals/06-autopay-landing-large.png"), [0, 0, 2680, 1508], size),
    thumb: (size) => crop(original("autopay-eg/originals/06-autopay-landing-large.png"), [180, 110, 1010, 631], size),
    share: (size) => crop(original("autopay-eg/originals/06-autopay-landing-large.png"), [20, 82, 1175, 1402], size),
  },
  "your-obour-guide": {
    card: async (size) => stage(size, [{ piece: await obourPhone(760), left: 420, top: 72 }]),
    thumb: async (size) => stage(size, [{ piece: await obourPhone(420), left: 110, top: 28 }]),
    share: async (size) => stage(size, [{ piece: await obourPhone(384), left: 72, top: 60 }]),
  },
  cashly: {
    card: async (size) =>
      stage(size, [
        { piece: await cashlyPhone("en", 560), left: 200, top: 72 },
        { piece: await cashlyPhone("ar", 560), left: 840, top: 72 },
      ]),
    thumb: (size) => crop(original("cashly/home-en-1320x2868.png"), [216, 884, 888, 555], size),
    share: async (size) => stage(size, [{ piece: await cashlyPhone("en", 384), left: 72, top: 60 }]),
  },
  "atlas-med": {
    card: async (size) => crop(await atlasBrand(), [120, 0, 3360, 1890], size),
    thumb: async (size) => crop(await atlasBrand(), [288, 0, 3024, 1890], size),
    share: async (size) =>
      stage(size, [centred(size, await rounded(await atlasBrand(), [456, 570, 750, 750], 300, 0))], "#f5f3ee"),
  },
  "alzahaby-loyalty-app": {
    card: async (size) => crop(await alzahabyArt(), [290, 76, 1237, 696], size),
    thumb: async (size) => crop(await alzahabyArt(), [500, 84, 800, 500], size),
    share: async (size) => crop(await alzahabyArt(), [745, 76, 583, 696], size),
  },
  "riders-shopify-wordpress": {
    card: async (size) => crop(await ridersArt(), [472, 208, 1200, 675], size),
    thumb: (size) => crop(original("riders/cover/riders-cover-approved.png"), [70, 490, 722, 451], size),
    share: async (size) => crop(await ridersArt(), [1000, 70, 672, 802], size),
  },
  "chocolate-smart-vending": {
    card: async (size) => crop(await chocolateArt(), [604, 150, 1068, 601], size),
    thumb: (size) => crop(original("chocolate-smart-vending/cover.png"), [816, 168, 856, 535], size),
    share: (size) => crop(original("chocolate-smart-vending/cover.png"), [806, 84, 554, 661], size),
  },
  tawfir: {
    card: async (size) =>
      stage(size, [
        { piece: await tawfirPhone("2-splash", 520, [420, 1300]), left: 240, top: 72 },
        { piece: await tawfirPhone("07_Home", 520), left: 840, top: 72 },
      ]),
    thumb: (size) => crop(original("tawfir/source-pack/assets/07_Home.png"), [0, 780, 750, 469], size),
    share: async (size) => stage(size, [{ piece: await tawfirPhone("07_Home", 384), left: 72, top: 60 }]),
  },
};

for (const [slug, drawing] of Object.entries(DRAWINGS)) {
  PICTURES[slug] = {
    card: () => drawing.card(),
    thumb: (size) => drawing.emblem(size.width, size.height),
    share: (size) => drawing.emblem(size.width, size.height),
  };
}

export const PICTURE_SLUGS = Object.keys(PICTURES);

/** One picture as a PNG buffer: `card`, `thumb`, or `share` (the share-card panel). */
export async function renderPicture(slug, kind, size) {
  await loadIcons(DRAWING_ICONS);
  const picture = PICTURES[slug];
  if (!picture) throw new Error(`No picture is defined for ${slug}`);
  const pipeline = await picture[kind](size);
  return pipeline.png().toBuffer();
}

/* -------------------------------------------------------------------------- */
/* Manifest                                                                   */
/* -------------------------------------------------------------------------- */

const ILLUSTRATION = "Illustration.";

/** Files the site may show. `gallery` files are the untouched screens behind a crop. */
const MEDIA = [
  {
    slug: "smart-lockers-platform",
    alt: "A wall of smart lockers with clear doors under a lit sign",
    gallery: [{ role: "machine-photo", name: "screenshot-01.webp", alt: "A wall of smart lockers with 24 clear doors." }],
  },
  {
    slug: "warqah-store",
    alt: "The Warqah Store home page in Arabic, with school supplies, study notes and gifts",
    caption: "The storefront.",
    gallery: [{ role: "product-screenshot", name: "screenshot-01.webp", alt: "The full Warqah Store home page in Arabic", caption: "The storefront." }],
  },
  {
    slug: "your-obour-guide",
    alt: "Your Obour Guide home screen in Arabic, with search, quick filters and the places map",
    caption: "The Arabic home screen.",
    gallery: [{ role: "mobile-screenshot", name: "screen-home-ar.webp", alt: "Your Obour Guide home screen in Arabic", caption: "The Arabic home screen." }],
  },
  {
    slug: "autopay-eg",
    alt: "The Autopay EG home page in Arabic, with an example invoice paid from a phone wallet",
    caption: "The website, with an example invoice.",
    gallery: [{ role: "product-screenshot", name: "screenshot-03.webp", alt: "The full Autopay EG invoice page for a demo store", caption: "Invoice page for a demo store." }],
  },
  {
    slug: "nabd",
    alt: "A store event goes through NABD and out to WhatsApp and Telegram",
    caption: ILLUSTRATION,
  },
  {
    slug: "smart-analyst",
    alt: "A merchant asks in Arabic why sales fell this month, and the assistant answers with text and a chart drawn from orders, products and customers",
    caption: "Illustration, not a real screen.",
  },
  {
    slug: "wasfaty-smart-vending",
    alt: "A prescription is loaded and authorised, a vending machine dispenses the medicine, then the claim is sent",
    caption: ILLUSTRATION,
  },
  {
    slug: "alzahaby-loyalty-app",
    alt: "The Elzahaby loyalty app on a phone beside a member card with a code to scan",
    caption: ILLUSTRATION,
  },
  {
    slug: "riders-shopify-wordpress",
    alt: "Riders sits between an online store and a delivery route across Kuwait",
    caption: ILLUSTRATION,
  },
  {
    slug: "chocolate-smart-vending",
    alt: "A phone with a chocolate order, an open gift box and a locker that is ready to collect from",
    caption: ILLUSTRATION,
  },
  {
    slug: "sim-express",
    alt: "A self-service kiosk with four steps: choose a package, identity step, activate, SIM or eSIM",
    caption: ILLUSTRATION,
  },
  {
    slug: "tawfir",
    alt: "Two Tawfir customer app screens: the opening screen and the list of food categories",
    caption: "Customer app screens. Another developer built the app; I built the backend and web.",
  },
  {
    slug: "pdf-extractor",
    alt: "A PDF or Word file is read directly, or with OCR when it is a scan, and becomes clean text",
    caption: ILLUSTRATION,
  },
  {
    slug: "pinoyaid",
    alt: "A campaign is submitted, reviewed and published, then receives a donation and a withdrawal",
    caption: ILLUSTRATION,
  },
  {
    slug: "cashly",
    alt: "Cashly home screens in English and Arabic, showing the money left after commitments",
    caption: "English and Arabic home screens with sample data.",
    gallery: [
      { role: "mobile-screenshot", name: "store-home-en.webp", alt: "Cashly store picture with the English home screen and sample data" },
      { role: "mobile-screenshot", name: "store-home-ar.webp", alt: "Cashly store picture with the Arabic home screen and sample data" },
    ],
  },
  {
    slug: "atlas-med",
    alt: "The Atlas Med logo with its line, Your map to excellence",
    gallery: [{ role: "product-screenshot", name: "brand.webp", alt: "The Atlas Med logo with its line, Your map to excellence" }],
  },
];

/**
 * Older files that stay online because shared links and search engines may still
 * ask for them. The site must not show them: they carry disputed figures, wrong
 * labels or review notes.
 */
const RETIRED = /^(?:cover|cover-card|architecture|screenshot-0[1-3])\.webp$/;
const SHARE_FILES = /^(?:share|share-2|opengraph)\.jpg$/;
/** Drawn by `build-architecture-pictures.mjs` and listed in `orbit-dossiers.ts`. */
const SYSTEM_MAP = /^system-map(?:-2)?\.webp$/;

function sha256(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

async function buildManifest() {
  const projects = [];
  for (const { slug, alt, caption = null, gallery = [] } of MEDIA) {
    const files = [
      { role: "cover-card", name: "thumb.webp", alt, caption },
      { role: "cover", name: "card.webp", alt, caption },
      ...gallery,
    ];
    const listed = new Set(files.map(({ name }) => name));
    const unknown = fs
      .readdirSync(path.join(PUBLIC_PROJECTS, slug))
      .filter((name) => !listed.has(name) && !RETIRED.test(name) && !SHARE_FILES.test(name) && !SYSTEM_MAP.test(name));
    if (unknown.length) throw new Error(`Unlisted files in ${slug}: ${unknown.join(", ")}`);

    const assets = [];
    for (const [order, file] of files.entries()) {
      const target = path.join(PUBLIC_PROJECTS, slug, file.name);
      const { format, width, height } = await sharp(target).metadata();
      if (format !== "webp") throw new Error(`Not a WebP file: ${slug}/${file.name}`);
      assets.push({
        role: file.role,
        src: `/portfolio/projects/${slug}/${file.name}`,
        width,
        height,
        aspectRatio: Number((width / height).toFixed(4)),
        alt: file.alt,
        caption: file.caption ?? null,
        order,
        sha256: sha256(target),
      });
    }
    projects.push({ slug, assets });
  }
  return { schemaVersion: 1, projects };
}

function writeJson(target, value) {
  const candidate = `${target}.candidate-${process.pid}`;
  fs.writeFileSync(candidate, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  fs.renameSync(candidate, target);
}

/* -------------------------------------------------------------------------- */
/* Build                                                                      */
/* -------------------------------------------------------------------------- */

/** Lowers the quality until the file fits its budget. */
export async function encodeWithin(maxBytes, encode, qualities = [94, 90, 86, 82, 78]) {
  for (const quality of qualities) {
    const data = await encode(quality);
    if (data.length <= maxBytes) return data;
  }
  throw new Error(`Picture stays above ${Math.round(maxBytes / 1024)} KB`);
}

async function publishPictures() {
  for (const slug of PICTURE_SLUGS) {
    for (const [kind, size] of [["card", CARD], ["thumb", THUMB]]) {
      const png = await renderPicture(slug, kind, size);
      const data = await encodeWithin(size.maxBytes, (quality) =>
        sharp(png).removeAlpha().webp({ quality, effort: 6, smartSubsample: true }).toBuffer(),
      );
      fs.writeFileSync(source(slug, `${kind}.webp`), data);
      console.log(`${slug}/${kind}.webp`, `${Math.round(data.length / 1024)} KB`);
    }
  }
}

/** The still picture behind the play button of the home page video. */
async function publishVideoPoster() {
  const size = { width: 1920, height: 1080 };
  const cashly = await phone(original("cashly/home-en-1320x2868.png"), [181, 707, 958, 1672], 678);
  const poster = await stage(
    size,
    [
      { piece: await obourPhone(678), left: 210, top: 174 },
      { piece: cashly, left: 1032, top: 258 },
    ],
    COLOR.deep,
  );
  const png = await poster.png().toBuffer();
  const data = await encodeWithin(CARD.maxBytes, (quality) =>
    sharp(png).removeAlpha().webp({ quality, effort: 6, smartSubsample: true }).toBuffer(),
  );
  fs.writeFileSync(path.join(ROOT, "public", "promo", "poster.webp"), data);
}

/** Writes `<name>-sm.webp` beside each logo; the original is left alone. */
async function publishSmallLogos() {
  for (const logo of LOGOS) {
    const { dir, name } = path.parse(logo);
    const target = path.join(PUBLIC_IMAGES, dir, `${name}-sm.webp`);
    const info = await sharp(path.join(PUBLIC_IMAGES, logo))
      .resize(LOGO_EDGE, LOGO_EDGE, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 88, alphaQuality: 90, effort: 6 })
      .toFile(target);
    console.log(path.relative(ROOT, target), `${info.width}x${info.height}`, `${info.size} B`);
  }
}

async function main() {
  if (!process.argv.includes("--manifest-only")) {
    await loadFont();
    await publishPictures();
    await publishSmallLogos();
    await publishVideoPoster();
  }
  const manifest = await buildManifest();
  writeJson(MANIFEST_OUT, manifest);
  console.log(`manifest: ${manifest.projects.length} projects`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
