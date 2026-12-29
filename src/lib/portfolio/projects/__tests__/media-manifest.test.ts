import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { CANONICAL_PROJECT_SLUGS } from "@/lib/portfolio/projects/canonical-projects";
import manifest from "@/lib/portfolio/projects/data/public-media-manifest.json";
import { PublicMediaRepository } from "@/lib/portfolio/projects/media-repository";
import { publicMediaManifestSchema } from "@/lib/portfolio/projects/media-schema";
import { ORBIT_SYSTEMS } from "@/lib/portfolio/projects/orbit-systems";

const root = process.cwd();
const publicRoot = path.join(root, "public", "portfolio", "projects");
const unsafePublicPath =
  /(?:\.portfolio-private|notion|source-pack|candidate|rejected|original|backup|private|token|credential|secret|x-amz-|signature=)/i;

/** Kept online for links already shared, but shown nowhere on the site. */
const retiredPicture = /^(?:cover|cover-card|architecture|screenshot-0[1-3])\.webp$/;
/** Share cards. Metadata uses these, not the manifest. */
const shareCard = /^(?:share|share-2|share-index|opengraph)\.jpg$/;
/** Architecture drawings. The project dossiers list these. */
const systemMap = /^system-map(?:-2)?\.webp$/;

function listFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory() ? listFiles(fullPath) : [fullPath];
  });
}

describe("public media manifest", () => {
  it("parses and enforces canonical media contracts", () => {
    const parsed = publicMediaManifestSchema.parse(manifest);
    expect(parsed.projects.map(({ slug }) => slug).sort()).toEqual(
      [...CANONICAL_PROJECT_SLUGS].sort(),
    );
    expect(() => new PublicMediaRepository(parsed)).not.toThrow();
  });

  it("describes each picture exactly as the project data does", () => {
    const repository = new PublicMediaRepository(manifest);
    for (const { slug, cover, thumb } of ORBIT_SYSTEMS) {
      const media = repository.getProjectMedia(slug);
      expect(media.cover).toMatchObject({
        src: cover.src,
        width: cover.width,
        height: cover.height,
        alt: cover.alt,
        caption: cover.caption ?? null,
      });
      expect(media.coverCard).toMatchObject({
        src: thumb.src,
        width: thumb.width,
        height: thumb.height,
        alt: thumb.alt,
      });
    }
  });

  it("never lists a retired poster", () => {
    const names = manifest.projects.flatMap(({ assets }) =>
      assets.map(({ src }) => path.basename(src)),
    );
    for (const retired of ["cover.webp", "cover-card.webp", "architecture.webp"]) {
      expect(names).not.toContain(retired);
    }
  });

  it("matches every published file, dimension, and hash", async () => {
    const manifestFiles = new Set<string>();
    for (const project of manifest.projects) {
      const orders = project.assets.map(({ order }) => order);
      expect(new Set(orders).size).toBe(orders.length);
      expect(orders).toEqual([...orders].sort((a, b) => a - b));

      for (const asset of project.assets) {
        expect(asset.alt.trim()).not.toBe("");
        expect(asset.src).toMatch(
          new RegExp(`^/portfolio/projects/${project.slug}/[a-z0-9-]+\\.webp$`),
        );
        const fullPath = path.join(root, "public", asset.src.replace(/^\//, ""));
        manifestFiles.add(path.normalize(fullPath));
        expect(fs.existsSync(fullPath)).toBe(true);
        const metadata = await sharp(fullPath).metadata();
        expect(metadata.format).toBe("webp");
        expect(metadata.width).toBe(asset.width);
        expect(metadata.height).toBe(asset.height);
        expect(Number(((metadata.width ?? 1) / (metadata.height ?? 1)).toFixed(4))).toBe(
          asset.aspectRatio,
        );
        const hash = crypto
          .createHash("sha256")
          .update(fs.readFileSync(fullPath))
          .digest("hex");
        expect(hash).toBe(asset.sha256);
      }
    }

    const diskFiles = new Set(listFiles(publicRoot).map(path.normalize));
    const unlisted = [...diskFiles]
      .filter((file) => !manifestFiles.has(file))
      .map((file) => path.basename(file))
      .filter((name) => ![retiredPicture, shareCard, systemMap].some((kept) => kept.test(name)));
    expect(unlisted).toEqual([]);
    for (const file of diskFiles) {
      const publicPath = path.relative(publicRoot, file).replaceAll("\\", "/");
      expect(publicPath).not.toMatch(unsafePublicPath);
    }
  });

  it("contains public paths only", () => {
    const serialized = JSON.stringify(manifest);
    expect(serialized).not.toMatch(/[a-z]:[\\/](?![\\/])/i);
    expect(serialized).not.toMatch(/\.portfolio-private/i);
    expect(serialized).not.toMatch(/(?:notion\.so|notion\.com|x-amz-)/i);
    expect(serialized).not.toMatch(unsafePublicPath);
  });
});
