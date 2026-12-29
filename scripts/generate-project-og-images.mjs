/**
 * Builds the 1200x630 share cards as plain JPEG files, because WhatsApp and
 * Facebook do not show WebP or generated image routes.
 *
 * Names, summaries and counts come from `orbit-systems.ts`, so a card can never
 * disagree with the page. The older `opengraph.jpg` files are left untouched:
 * they answer for links that were already shared.
 *
 *   node scripts/generate-project-og-images.mjs          all of them
 *   node scripts/generate-project-og-images.mjs <slug>   one project
 */
import fs from "node:fs/promises";
import path from "node:path";

import { createJiti } from "jiti";
import sharp from "sharp";

import {
  COLOR,
  PICTURE_SLUGS,
  PUBLIC_PROJECTS,
  ROOT,
  encodeWithin,
  loadFont,
  renderPicture,
  textLine,
} from "./publish-portfolio-media.mjs";

const WIDTH = 1200;
const HEIGHT = 630;
const MAX_BYTES = 200 * 1024;
const PANEL = { width: 528, height: HEIGHT };
const TEXT_LEFT = 64;
const TEXT_WIDTH = WIDTH - PANEL.width - TEXT_LEFT - 40;
const LINE_Y = 506;

/** The no-break space keeps "M. Alkady" together when the name wraps. */
const OWNER = "Abdalrhman M.\u00a0Alkady";
const ROLE = "Software Engineer";

async function measure(value, size) {
  const { info } = await sharp({ text: { text: value.replaceAll("&", "&amp;"), font: `Geist ${size}`, dpi: 72 } })
    .png()
    .toBuffer({ resolveWithObject: true });
  return info.width;
}

async function wrap(value, size) {
  const lines = [];
  let current = "";
  for (const word of value.split(" ")) {
    const candidate = current ? `${current} ${word}` : word;
    if (current && (await measure(candidate, size)) > TEXT_WIDTH) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  return [...lines, current];
}

/** Text on the left, picture on the right, one signal line running into it. */
async function shareCard({ title, text, footer, panel }) {
  const titleLines = await wrap(title, 64);
  const textLines = await wrap(text, 30);
  const titleTop = 128;
  const textTop = titleTop + (titleLines.length - 1) * 70 + 62;
  const textBottom = textTop + (textLines.length - 1) * 42;
  if (textBottom > LINE_Y - 34) throw new Error(`Too much text on the card for ${title}`);

  const body = [
    ...titleLines.map((line, index) =>
      textLine(line, { x: TEXT_LEFT - 3, y: titleTop + index * 70, size: 64, bold: true }),
    ),
    ...textLines.map((line, index) =>
      textLine(line, { x: TEXT_LEFT, y: textTop + index * 42, size: 30, fill: COLOR.secondary }),
    ),
    `<path d="M${TEXT_LEFT} ${LINE_Y} H${WIDTH - PANEL.width}" stroke="${COLOR.accent}" stroke-width="3"/>`,
    `<circle cx="${TEXT_LEFT + 6}" cy="${LINE_Y}" r="6" fill="${COLOR.accent}"/>`,
    textLine(footer, { x: TEXT_LEFT, y: 562, size: 26 }),
  ].join("");

  const canvas = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}"><rect width="${WIDTH}" height="${HEIGHT}" fill="${COLOR.deep}"/>${body}</svg>`,
  );
  return sharp(canvas)
    .composite([{ input: panel, left: WIDTH - PANEL.width, top: 0 }])
    .removeAlpha()
    .png()
    .toBuffer();
}

/** The first two project pictures, one above the other. */
async function indexPanel(slugs) {
  const tile = { width: PANEL.width, height: PANEL.height / 2 };
  const layers = await Promise.all(
    slugs.map(async (slug, index) => ({
      input: await sharp(path.join(PUBLIC_PROJECTS, slug, "thumb.webp"))
        .resize(tile.width, tile.height, { fit: "cover" })
        .toBuffer(),
      left: 0,
      top: index * tile.height,
    })),
  );
  return sharp({ create: { ...PANEL, channels: 3, background: COLOR.surface } })
    .composite(layers)
    .png()
    .toBuffer();
}

async function writeCard(file, card) {
  const png = await shareCard(card);
  const data = await encodeWithin(MAX_BYTES, (quality) =>
    sharp(png).jpeg({ quality, progressive: false, chromaSubsampling: "4:4:4" }).toBuffer(),
  );
  await fs.writeFile(file, data);
  console.log(path.relative(ROOT, file), `${Math.round(data.length / 1024)} KB`);
}

async function main() {
  const jiti = createJiti(import.meta.url, { alias: { "@": path.join(ROOT, "src") } });
  const { ORBIT_COUNTS, ORBIT_SYSTEMS } = await jiti.import(
    path.join(ROOT, "src/lib/portfolio/projects/orbit-systems.ts"),
  );
  const { projectSocialImagePath } = await jiti.import(
    path.join(ROOT, "src/lib/metadata/social-image.ts"),
  );
  const only = process.argv[2];
  const drawn = new Set(PICTURE_SLUGS);
  const missing = ORBIT_SYSTEMS.filter(({ slug }) => !drawn.has(slug));
  if (missing.length || drawn.size !== ORBIT_SYSTEMS.length) {
    throw new Error("The project list and the picture list do not match");
  }

  await loadFont();
  const counts = `${ORBIT_COUNTS.total} systems built, ${ORBIT_COUNTS.live} live today`;

  if (!only) await writeCard(path.join(ROOT, "public", "share-home.jpg"), {
    title: OWNER,
    text: ROLE,
    footer: counts,
    panel: await renderPicture("smart-lockers-platform", "share", PANEL),
  });
  if (!only) await writeCard(path.join(PUBLIC_PROJECTS, "share-index.jpg"), {
    title: "Projects",
    text: counts,
    footer: `${OWNER}, ${ROLE}`,
    panel: await indexPanel(ORBIT_SYSTEMS.slice(0, 2).map(({ slug }) => slug)),
  });
  for (const { slug, name, summary } of ORBIT_SYSTEMS) {
    if (only && slug !== only) continue;
    await writeCard(path.join(ROOT, "public", projectSocialImagePath(slug)), {
      title: name,
      text: summary,
      footer: `${OWNER}, ${ROLE}`,
      panel: await renderPicture(slug, "share", PANEL),
    });
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
