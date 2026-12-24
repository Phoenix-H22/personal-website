import { describe, expect, it } from "vitest";

import { CANONICAL_PROJECTS } from "@/lib/portfolio/projects/canonical-projects";
import editorial from "@/lib/portfolio/projects/data/public-projects.editorial.json";
import snapshot from "@/lib/portfolio/projects/data/public-projects.snapshot.json";
import { resolveDossier } from "@/lib/portfolio/projects/orbit-dossiers";
import {
  getAdjacentSystems,
  getOrbitSystemBySlug,
  LIVE_SYSTEMS,
  ORBIT_COUNTS,
  ORBIT_SYSTEMS,
  systemTier,
  type OrbitSystem,
} from "@/lib/portfolio/projects/orbit-systems";

function project(slug: string): OrbitSystem {
  const system = getOrbitSystemBySlug(slug);
  if (!system) throw new Error(`Unknown project: ${slug}`);
  return system;
}

/** Everything a visitor can read about one project. */
function publicText(system: OrbitSystem): string {
  return JSON.stringify([system, resolveDossier(system)]);
}

const wordCount = (text: string) => text.trim().split(/\s+/).length;

/** The owner approved these texts word for word, so their length is not ours to change. */
const APPROVED_WORDING = ["cashly", "atlas-med", "alzahaby-loyalty-app"];

describe("project list", () => {
  it("follows the canonical order and names", () => {
    expect(ORBIT_SYSTEMS.map(({ slug, name }) => ({ slug, title: name }))).toEqual(
      CANONICAL_PROJECTS,
    );
  });

  it("matches the counts the owner approved on 24 December 2026", () => {
    expect(ORBIT_COUNTS).toEqual({ total: 16, live: 9, own: 4, completed: 7 });
  });

  it("calls only the nine projects he named live", () => {
    expect(LIVE_SYSTEMS.map(({ slug }) => slug)).toEqual([
      "warqah-store",
      "smart-lockers-platform",
      "autopay-eg",
      "your-obour-guide",
      "cashly",
      "nabd",
      "atlas-med",
      "alzahaby-loyalty-app",
      "chocolate-smart-vending",
    ]);
  });

  it("puts his own products on the inner ring, then live, then completed", () => {
    expect(systemTier(project("cashly"))).toBe(0);
    expect(systemTier(project("atlas-med"))).toBe(1);
    expect(systemTier(project("tawfir"))).toBe(2);
  });

  it("wraps neighbours round at both ends", () => {
    expect(getAdjacentSystems("warqah-store").previous.slug).toBe("pinoyaid");
    expect(getAdjacentSystems("pinoyaid").next.slug).toBe("warqah-store");
    expect(() => getAdjacentSystems("not-a-project")).toThrow("Unknown project");
  });
});

describe("one set of facts", () => {
  const LINKS = { website: ["site", "client-site"], appStore: ["app-store"], googlePlay: ["google-play"] };

  it.each(ORBIT_SYSTEMS.map((system) => [system.slug, system] as const))(
    "%s: the snapshot says the same as the project list",
    (slug, system) => {
      const record = snapshot.projects.find((item) => item.slug === slug);
      expect(record).toMatchObject({
        title: system.name,
        ownership: system.ownership,
        systemType: system.systemType,
        shortTagline: system.summary,
        technologies: system.tech,
        role: resolveDossier(system).facts.role,
      });
      expect(record?.status === "live").toBe(system.status === "Live");
      expect(record?.verifiedMetrics.map(({ value, label }) => ({ value, label }))).toEqual(
        system.results,
      );
      for (const [field, kinds] of Object.entries(LINKS)) {
        expect(record?.links[field as keyof typeof LINKS]).toBe(
          system.links.find(({ kind }) => kinds.includes(kind))?.href ?? null,
        );
      }
    },
  );

  it("keeps the editorial input equal to the snapshot", () => {
    for (const { ownershipTypeOverride, ...fields } of editorial.projects) {
      const record = snapshot.projects.find(({ slug }) => slug === fields.slug);
      expect(record).toMatchObject(fields);
      expect(record?.ownershipType === "founder-built").toBe(
        ownershipTypeOverride === "founder-built",
      );
    }
  });
});

describe("case studies", () => {
  it.each(ORBIT_SYSTEMS.map((system) => [system.slug, system] as const))(
    "%s: is complete and fits the layout",
    (slug, system) => {
      const { problem, built, mechanisms, architecture } = resolveDossier(system);
      expect(problem).not.toBe("");
      expect(built).not.toBe("");

      expect(mechanisms.map(({ code }) => code)).toEqual(["0x01", "0x02", "0x03"]);
      for (const { how } of mechanisms) {
        expect(how).toMatch(/\.$/);
        expect(wordCount(how)).toBeLessThanOrEqual(90);
        if (!APPROVED_WORDING.includes(slug)) expect(wordCount(how)).toBeGreaterThanOrEqual(40);
      }

      expect(architecture.length).toBeGreaterThanOrEqual(5);
      expect(architecture.length).toBeLessThanOrEqual(8);
      expect(new Set(architecture.map(({ id }) => id)).size).toBe(architecture.length);
      for (const { label, detail = "" } of architecture) {
        expect(label.length).toBeLessThanOrEqual(32);
        expect(detail.length).toBeLessThanOrEqual(90);
      }
    },
  );

  it("marks the steps other people built", () => {
    const others = (slug: string) =>
      resolveDossier(project(slug))
        .architecture.filter(({ owner }) => owner === "other")
        .map(({ id }) => id);
    expect(others("alzahaby-loyalty-app")).toEqual(["backend"]);
    expect(others("tawfir")).toEqual(["find"]);
  });
});

describe("claims the owner ruled out", () => {
  it("uses no em dash, and no claim without a source", () => {
    const everything = ORBIT_SYSTEMS.map(publicText).join("\n") + JSON.stringify(snapshot);
    expect(everything).not.toMatch(
      /—|\b397\b|\b143\b|7K\+|82K|every product layer|end[ -]to[ -]end|production systems?\b|July 2026|docs\.smartlockers/i,
    );
  });

  it.each([
    ["alzahaby-loyalty-app", /laravel|sanctum|php|blade|ledger/i],
    ["smart-analyst", /\blive\b|langchain|\brag\b|embedding|mysql/i],
    ["wasfaty-smart-vending", /oauth|hmac|mqtt|horizon|laravel 9|\blive\b/i],
    ["autopay-eg", /mysql|horizon|gateway/i],
    ["your-obour-guide", /redis|laravel 11/i],
    ["nabd", /\balone\b|\bsolo\b|email|20K|200/i],
    ["tawfir", /user roles|languages/i],
  ])("%s never mentions %s", (slug, pattern) => {
    expect(publicText(project(slug))).not.toMatch(pattern);
  });
});
