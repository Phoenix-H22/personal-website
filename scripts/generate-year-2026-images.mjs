/**
 * Pictures for /2026: the share card and the four app screens.
 *
 *   node scripts/generate-year-2026-images.mjs --share <capture.png>
 *   node scripts/generate-year-2026-images.mjs --screens
 *
 * The capture is the canvas of the opening view, at least 1200 by 630, taken in
 * a browser: the city is drawn by the graphics card, so Node cannot make it.
 *
 * The screens are cropped from the app repositories next to this one, so they
 * can only be rebuilt on the author's machine. Elzahaby shows the logo from its
 * opening screen, because no screenshot of it has been exported yet.
 */
import fs from "node:fs/promises";
import path from "node:path";

import sharp from "sharp";

import { COLOR, PUBLIC_PROJECTS, ROOT, encodeWithin, loadFont, textLine } from "./publish-portfolio-media.mjs";

const OUT = path.join(ROOT, "public", "2026");
const REPOSITORIES = path.join(ROOT, "..");
const SCREEN = { width: 540, height: 1170 };
const SHARE = { width: 1200, height: 630 };

async function writeScreen(name, picture) {
  const file = path.join(OUT, `${name}.webp`);
  const data = await picture.webp({ quality: 86 }).toBuffer();
  await fs.writeFile(file, data);
  console.log(path.relative(ROOT, file), `${Math.round(data.length / 1024)} KB`);
}

async function screens() {
  const fit = { ...SCREEN, fit: "cover", position: "top" };
  await writeScreen(
    "atlas-med",
    sharp(
      path.join(REPOSITORIES, "menoufia-med/private/store-assets/generator/raw/home_default_en.png"),
    ).resize(fit),
  );
  const cashly = await sharp(
    path.join(REPOSITORIES, "cashly-mobile/store-assets/screenshots/en/iphone-1320x2868/01-home.png"),
  )
    .extract({ left: 180, top: 707, width: 960, height: 2081 })
    .resize(fit)
    .png()
    .toBuffer();
  // Half a row shows behind the bar at the foot. Only the bar stays.
  const bar = { left: 15, top: 1064, width: 510, height: 92 };
  const edges = [
    [32, 0, 170, 10],
    [310, 0, 168, 10],
    [30, 81, 176, 11],
    [306, 81, 174, 11],
    [30, 0, 198, 5],
    [286, 0, 192, 5],
    [30, 87, 198, 5],
    [286, 87, 192, 5],
  ].map(([x, y, width, height]) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="#fafcf9"/>`);
  const barOnly = await sharp(cashly)
    .extract(bar)
    .composite([
      { input: Buffer.from(`<svg width="${bar.width}" height="${bar.height}">${edges.join("")}</svg>`) },
      {
        input: Buffer.from(`<svg width="${bar.width}" height="${bar.height}"><rect width="100%" height="100%" rx="46"/></svg>`),
        blend: "dest-in",
      },
    ])
    .png()
    .toBuffer();
  await writeScreen(
    "cashly",
    sharp(cashly).composite([
      {
        input: Buffer.from(`<svg width="${SCREEN.width}" height="146"><rect width="100%" height="100%" fill="#f3f6f2"/></svg>`),
        left: 0,
        top: SCREEN.height - 146,
      },
      { input: barOnly, left: bar.left, top: bar.top },
    ]),
  );
  await writeScreen(
    "your-obour-guide",
    sharp(path.join(PUBLIC_PROJECTS, "your-obour-guide", "screen-home-ar.webp")).resize(fit),
  );
  const logo = await sharp(
    path.join(REPOSITORIES, "elzahaby/elzahaby-app/assets/images/logo_square.png"),
  )
    .resize(400)
    .toBuffer();
  await writeScreen(
    "alzahaby-loyalty-app",
    sharp({ create: { ...SCREEN, channels: 3, background: "#f9f9f9" } }).composite([
      { input: logo, left: 70, top: 360 },
    ]),
  );
}

/** The opening view of the city, with the title where the page has it. */
async function shareCard(capture) {
  await loadFont();
  const title = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SHARE.width}" height="${SHARE.height}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset=".56" stop-color="#02050b" stop-opacity="0"/><stop offset=".8" stop-color="#02050b" stop-opacity=".86"/><stop offset="1" stop-color="#02050b" stop-opacity=".95"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/>${textLine("The city I built in 2026", { x: 56, y: 526, size: 78, bold: true })}${textLine("Abdalrhman M. Alkady", { x: 58, y: 582, size: 32, fill: "#d5e0ec" })}${textLine("alkady.dev/2026", { x: 1144, y: 582, size: 32, fill: COLOR.accent, anchor: "end" })}</svg>`,
  );
  const picture = await sharp(capture)
    .resize({ ...SHARE, fit: "cover", position: "top" })
    .composite([{ input: title }])
    .png()
    .toBuffer();
  const data = await encodeWithin(200 * 1024, (quality) =>
    sharp(picture).jpeg({ quality, progressive: false, chromaSubsampling: "4:4:4" }).toBuffer(),
  );
  await fs.writeFile(path.join(OUT, "share.jpg"), data);
  console.log("public/2026/share.jpg", `${Math.round(data.length / 1024)} KB`);
  // The part above the words, for the card on the home page.
  await sharp(data)
    .extract({ left: 90, top: 0, width: 1080, height: 432 })
    .resize(760, 304)
    .webp({ quality: 70, smartSubsample: true })
    .toFile(path.join(OUT, "city-card.webp"));
}

await fs.mkdir(OUT, { recursive: true });
if (process.argv.includes("--screens")) await screens();
const share = process.argv.indexOf("--share");
if (share > 0) await shareCard(path.resolve(process.argv[share + 1]));
