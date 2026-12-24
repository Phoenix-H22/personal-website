import fs from "node:fs";
import path from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import {
  AdaptiveStackLens,
  getProjectNavigationTarget,
  reduceLensSelection,
} from "@/components/portfolio/hero/adaptive-stack-lens";
import { getAdaptiveSignalRoute } from "@/components/portfolio/hero/adaptive-signal-route";
import {
  createProjectRotationClock,
  getNextProjectIndex,
  PROJECT_ROTATION_INTERVAL_MS,
  PROJECT_SELECTION_COOLDOWN_MS,
  shouldRotateProjects,
} from "@/components/portfolio/hero/use-project-auto-rotation";
import { MotionPreferenceProvider } from "@/lib/motion-preference-context";
import { ADAPTIVE_HERO_CONTENT } from "@/lib/portfolio/adaptive-hero";
import {
  ADAPTIVE_STACK_LENS_MODES,
  DEFAULT_ADAPTIVE_STACK_LENS_SLUG,
} from "@/lib/portfolio/adaptive-stack-lens";
import {
  LIVING_TOOLCHAIN_PHASES,
  LIVING_TOOLCHAIN_PHRASES,
  LIVING_TOOLCHAIN_TIMING,
} from "@/lib/portfolio/living-toolchain";
import { ORBIT_COUNTS } from "@/lib/portfolio/projects/orbit-systems";
import { isCanonicalProjectSlug } from "@/lib/portfolio/projects/canonical-projects";
import {
  ENGINEERING_CASE_STUDY_FOUNDATIONS,
  ENGINEERING_CASE_STUDY_SECTION_ORDER,
  SELECTED_SYSTEM_CASE_STUDY_SLUGS,
} from "@/lib/portfolio/engineering-case-study-foundations";

vi.mock("server-only", () => ({}));

let selectors: typeof import("@/lib/portfolio/projects/selectors");

beforeAll(async () => {
  selectors = await import("@/lib/portfolio/projects/selectors");
});

afterEach(() => {
  vi.useRealTimers();
});

const root = process.cwd();
// Git checks files out with CRLF on Windows; the patterns below expect LF.
const readSource = (file: string) =>
  fs.readFileSync(path.join(root, file), "utf8").replace(/\r\n/g, "\n");

describe("Phase E.3 living Adaptive Stack hero", () => {
  it("uses Software Engineer as the primary identity without a visible seniority claim", () => {
    const visibleCopy = JSON.stringify(ADAPTIVE_HERO_CONTENT);
    expect(visibleCopy).not.toMatch(/\b(senior|expert|rockstar|ninja|10x engineer)\b/i);
    expect(ADAPTIVE_HERO_CONTENT.identity).toBe("SOFTWARE ENGINEER");
    expect(ADAPTIVE_HERO_CONTENT.eyebrow).toBe(
      "BUILDING PRODUCTION SOFTWARE SINCE 2021",
    );
    expect(ADAPTIVE_HERO_CONTENT.statement.join(" ")).toBe(
      "I learn the system, choose what fits, and ship what survives production.",
    );
    expect(ADAPTIVE_HERO_CONTENT.summary).toBe(
      "I build production software across SaaS, commerce, payments, integrations, and connected systems.",
    );
    expect(ADAPTIVE_HERO_CONTENT.fundamentals).toBe(
      "Built before AI became a daily development tool. Now I use research, automation, and AI to move faster — without outsourcing the thinking.",
    );
  });

  it("defines the exact approved Living Toolchain phrases and restrained timing", () => {
    expect(LIVING_TOOLCHAIN_PHRASES).toEqual([
      "Laravel + PHP",
      "Node.js + TypeScript",
      "Python + Automation",
      "Flutter + Dart",
      "React + Next.js",
      "Vue + Inertia",
      "Redis + Queues",
      "PostgreSQL + MySQL",
      "APIs + Webhooks",
      "Linux + Nginx",
      "MQTT + Edge Devices",
      "Shopify + WordPress",
      "Payments + Integrations",
      "OCR + Document Pipelines",
    ]);
    expect(LIVING_TOOLCHAIN_PHRASES[0]).toBe("Laravel + PHP");
    expect(LIVING_TOOLCHAIN_PHRASES).toContain("Python + Automation");
    expect(LIVING_TOOLCHAIN_PHRASES).toContain("MQTT + Edge Devices");
    expect(LIVING_TOOLCHAIN_PHRASES).toContain("OCR + Document Pipelines");
    expect(LIVING_TOOLCHAIN_PHRASES).not.toContain("AI Tools + Research");
    expect(LIVING_TOOLCHAIN_PHRASES.join(" ")).not.toMatch(
      /Kubernetes|AWS Cloud|Microservices|Machine Learning|RAG|LangChain|AI Agents|Blockchain|Web3|\bGo\b|\bRust\b|\bJava\b|\.NET/,
    );
    expect(LIVING_TOOLCHAIN_PHRASES.every((phrase) => !phrase.includes("/"))).toBe(true);
    expect(LIVING_TOOLCHAIN_PHASES).toEqual(["HOLD", "ERASE", "SWITCH", "TYPE"]);
    expect(LIVING_TOOLCHAIN_TIMING.type).toBeGreaterThanOrEqual(35);
    expect(LIVING_TOOLCHAIN_TIMING.type).toBeLessThanOrEqual(55);
    expect(LIVING_TOOLCHAIN_TIMING.erase).toBeGreaterThanOrEqual(20);
    expect(LIVING_TOOLCHAIN_TIMING.erase).toBeLessThanOrEqual(35);
    expect(LIVING_TOOLCHAIN_TIMING.hold).toBeGreaterThanOrEqual(1300);
    expect(LIVING_TOOLCHAIN_TIMING.hold).toBeLessThanOrEqual(1900);
    expect(LIVING_TOOLCHAIN_TIMING.switch).toBeGreaterThanOrEqual(100);
    expect(LIVING_TOOLCHAIN_TIMING.switch).toBeLessThanOrEqual(180);
  });

  it("renders one server-first accessible Living Toolchain without noisy announcements", () => {
    const hero = readSource(
      "src/components/portfolio/hero/adaptive-engineer-hero.tsx",
    );
    const toolchain = readSource(
      "src/components/portfolio/hero/living-toolchain.tsx",
    );
    expect(hero.match(/<LivingToolchain\s*\/>/g)).toHaveLength(1);
    expect(toolchain.match(/data-living-toolchain/g)).toHaveLength(1);
    expect(toolchain).toContain("LIVING_TOOLCHAIN_PHRASES[0].length");
    expect(toolchain).toContain("? LIVING_TOOLCHAIN_PHRASES[0]");
    expect(toolchain).toContain('aria-hidden="true"');
    expect(toolchain).toContain("toolchainAccessible");
    expect(toolchain).not.toContain("aria-live");
    expect(toolchain).not.toMatch(/requestIdleCallback|setInterval/);
    expect(toolchain).toContain("window.requestAnimationFrame");
    expect(toolchain).toContain("window.cancelAnimationFrame");
    expect(toolchain).toContain('document.visibilityState === "hidden"');
    expect(toolchain).toContain('window.addEventListener("pageshow"');
    expect(toolchain).toContain('window.removeEventListener("pageshow"');
    expect(toolchain).toContain("window.clearTimeout");
    expect(toolchain).toContain("LIVING_TOOLCHAIN_PAUSE_EVENT");
    expect(toolchain).toContain("new IntersectionObserver");
    expect(toolchain).toContain("pauseUntilRef.current");
    expect(toolchain).toContain("generationRef.current");
    expect(toolchain).toContain("timerRef.current");
    expect(toolchain).not.toMatch(/addEventListener\(["'](?:blur|focus)["']/);
    expect(toolchain).not.toMatch(/hasFocus|watchdogFailed|heroMotionFallback/);
    expect(toolchain).not.toMatch(
      /motion-debug|portfolioLivingToolchainDebug|toolchainDebug|Full Motion|Default Full/,
    );
    expect(toolchain.match(/useToolchainScheduler\(running,/g)).toHaveLength(1);
  });

  it("defines exactly four presentation-only contexts and a valid default", () => {
    expect(ADAPTIVE_STACK_LENS_MODES.map(({ label, slug }) => ({ label, slug }))).toEqual([
      { label: "WARQAH STORE", slug: "warqah-store" },
      { label: "SMART LOCKERS", slug: "smart-lockers-platform" },
      { label: "YOUR OBOUR GUIDE", slug: "your-obour-guide" },
      { label: "NABD", slug: "nabd" },
    ]);
    expect(ADAPTIVE_STACK_LENS_MODES).toHaveLength(4);
    expect(
      ADAPTIVE_STACK_LENS_MODES.every(({ slug }) => isCanonicalProjectSlug(slug)),
    ).toBe(true);
    expect(
      ADAPTIVE_STACK_LENS_MODES.some(
        ({ slug }) => slug === DEFAULT_ADAPTIVE_STACK_LENS_SLUG,
      ),
    ).toBe(true);

    const allowedConfigurationKeys = [
      "accent",
      "caseStudyHref",
      "category",
      "description",
      "id",
      "index",
      "label",
      "metadata",
      "slug",
      "title",
    ];
    for (const mode of ADAPTIVE_STACK_LENS_MODES) {
      expect(Object.keys(mode).sort()).toEqual(allowedConfigurationKeys);
    }
  });

  it("derives public-safe editorial lens DTOs for canonical projects", async () => {
    const modes = await selectors.getAdaptiveStackLensProjects();
    expect(modes).toHaveLength(4);

    for (const mode of modes) {
      const project = await selectors.getProjectBySlug(mode.slug);
      expect(project).not.toBeNull();
      expect(mode.title.length).toBeGreaterThan(0);
      expect(mode.description.length).toBeGreaterThan(0);
      expect(mode.description.length).toBeLessThanOrEqual(120);
      expect(mode.metadata).toHaveLength(2);
      expect(mode.metadata.every(({ label, value }) => label && value)).toBe(true);
      expect(mode.technologies.length).toBeGreaterThan(0);
      expect(mode.technologies.length).toBeLessThanOrEqual(4);
      expect(mode.technologies.every(Boolean)).toBe(true);
      expect(mode.caseStudyHref).toBe(`/projects/${mode.slug}`);
    }
  });

  it("renders one primary narrative, one proof line, and the approved CTA hierarchy", () => {
    const hero = readSource(
      "src/components/portfolio/hero/adaptive-engineer-hero.tsx",
    );
    expect(hero).not.toMatch(/^\s*["']use client["']/m);
    expect(hero.match(/className={styles\.narrative}/g)).toHaveLength(1);
    expect(hero.match(/data-proof-ribbon/g)).toHaveLength(1);
    expect(ADAPTIVE_HERO_CONTENT.proof).toEqual([
      `${ORBIT_COUNTS.total} systems built`,
      `${ORBIT_COUNTS.live} live today`,
      `${ORBIT_COUNTS.own} products of my own`,
      "20K average monthly orders at Mohssilh",
    ]);
    expect(hero).toContain("ADAPTIVE_HERO_CONTENT.proof.map");
    // A changed project count must never take the page down.
    expect(hero).not.toMatch(/\bthrow\b/);
    // Freelance-platform credentials live in the lower social-proof section, not the hero.
    expect(hero).not.toMatch(/UPWORK|JOB SUCCESS/i);
    expect(hero).not.toMatch(/\bJSS\b/);
    expect(hero).toMatch(/href="#work"[^>]*>[\s\S]*?See my projects/);
    expect(hero.match(/<RecruiterBriefSection\s*\/>/g)).toHaveLength(1);
    expect(hero).not.toContain("RecruiterBriefDialog");
    expect(hero).toContain("href={RECRUITER_PROFILE.resume}");
    expect(hero).toContain("Resume (PDF)");
  });

  it("shows the promo video in place of the retired Adaptive Stack Lens", () => {
    const hero = readSource(
      "src/components/portfolio/hero/adaptive-engineer-hero.tsx",
    );
    const lens = readSource(
      "src/components/portfolio/hero/adaptive-stack-lens.tsx",
    );
    const route = readSource(
      "src/components/portfolio/hero/adaptive-signal-route.tsx",
    );
    const stylesheet = readSource(
      "src/styles/portfolio/adaptive-engineer-hero.module.scss",
    );
    const v2Page = readSource("src/components/portfolio/portfolio-v2-page.tsx");
    const v2Route = readSource("src/app/v2/page.tsx");
    expect(hero.match(/data-adaptive-engineer-hero/g)).toHaveLength(1);
    expect(hero).not.toMatch(/HOW I WORK|PRIMARY STACK/);
    expect(hero).not.toMatch(/upworkArtifact|productionArtifact|supportingProof/);
    expect(`${hero}\n${lens}\n${route}\n${stylesheet}`).not.toMatch(
      /Operating Range|data-operating-range|data-operating-node|\.operatingRange/,
    );
    expect(hero).not.toMatch(/AdaptiveStackLens/);
    expect(hero.match(/<HeroPromoVideo\s*\/>/g)).toHaveLength(1);
    expect(stylesheet).not.toMatch(/\.narrative\s*{[^}]*opacity/);
    expect(`${hero}\n${lens}\n${v2Page}`).not.toMatch(
      /<video|<canvas|WebGL|Three\.js|three\/|@notion|notion_notion/i,
    );
    expect(lens).not.toMatch(/projects\/data|public-projects\.snapshot/);
    expect(v2Route).toContain(
      'import { PortfolioV2Page as PortfolioV2Experience } from "@/components/portfolio/portfolio-v2-page"',
    );
    expect(v2Route).toContain("return <PortfolioV2Experience />");
    expect(v2Page).toContain("<AdaptiveEngineerHero />");
    expect(v2Page).not.toContain("PortfolioVersionSwitch");

    const motionSources = `${hero}\n${lens}\n${readSource(
      "src/components/portfolio/hero/living-toolchain.tsx",
    )}`;
    expect(motionSources).not.toMatch(
      /navigator\.(?:userAgent|vendor|brands)|\b(?:Chrome|Chromium|Brave|Edge)\b|Edg\//,
    );
    const packageJson = readSource("package.json");
    expect(packageJson).not.toMatch(/typewriter|typed\.js|textplugin/i);
  });

  it("requests no video until the player is opened", () => {
    const frame = readSource("src/components/portfolio/hero/hero-promo-video.tsx");
    const player = readSource("src/components/portfolio/hero/promo-player.tsx");
    expect(frame).not.toMatch(/<video|\.mp4/);
    expect(frame).toMatch(/{open && [\s\S]*<PromoPlayer \/>/);

    const files = `${frame}\n${player}`.match(/\/promo\/[\w.-]+/g) ?? [];
    expect([...new Set(files)].sort()).toEqual([
      "/promo/poster.webp",
      "/promo/promo-1080.mp4",
      "/promo/promo-720.mp4",
      "/promo/promo-en.vtt",
    ]);
    for (const file of files) {
      expect(fs.existsSync(path.join(root, "public", file)), file).toBe(true);
    }
  });

  it("keeps the promo captions in order and inside the video", () => {
    const videoSeconds = 55.5;
    const times = [
      ...readSource("public/promo/promo-en.vtt").matchAll(
        /^(\d+):([\d.]+) --> (\d+):([\d.]+)$/gm,
      ),
    ].map(([, m1, s1, m2, s2]) => [+m1 * 60 + +s1, +m2 * 60 + +s2]);
    expect(times.length).toBeGreaterThan(0);
    times.forEach(([start, end], index) => {
      expect(end).toBeGreaterThan(start);
      expect(end).toBeLessThanOrEqual(times[index + 1]?.[0] ?? videoSeconds);
    });
  });

  // The lens is no longer on the page; its files are kept, so it must still render.
  it("still renders the retired lens with four project controls and one card", async () => {
    const modes = await selectors.getAdaptiveStackLensProjects();
    const markup = renderToStaticMarkup(
      createElement(
        MotionPreferenceProvider,
        null,
        createElement(AdaptiveStackLens, {
          modes,
          defaultSlug: DEFAULT_ADAPTIVE_STACK_LENS_SLUG,
        }),
      ),
    );
    expect(markup.match(/aria-label="Select project/g)).toHaveLength(4);
    expect(markup.match(/<article\b/g)).toHaveLength(1);
    for (const { label } of ADAPTIVE_STACK_LENS_MODES) expect(markup).toContain(label);
  });

  it("keeps click selection and preview state deterministic", () => {
    const initial = {
      pinnedIndex: 1,
      previewIndex: null,
      hasInteracted: false,
      revision: 0,
    };
    const previewed = reduceLensSelection(initial, { type: "preview", index: 3 });
    expect(previewed).toEqual({
      pinnedIndex: 1,
      previewIndex: 3,
      hasInteracted: true,
      revision: 0,
    });

    const selected = reduceLensSelection(previewed, { type: "select", index: 2 });
    expect(selected).toEqual({
      pinnedIndex: 2,
      previewIndex: 2,
      hasInteracted: true,
      revision: 1,
    });

    expect(reduceLensSelection(selected, { type: "preview", index: null })).toEqual({
      pinnedIndex: 2,
      previewIndex: null,
      hasInteracted: true,
      revision: 1,
    });
  });

  it("supports complete wrapping keyboard project navigation", () => {
    expect(getProjectNavigationTarget("ArrowRight", 3, 4)).toBe(0);
    expect(getProjectNavigationTarget("ArrowDown", 1, 4)).toBe(2);
    expect(getProjectNavigationTarget("ArrowLeft", 0, 4)).toBe(3);
    expect(getProjectNavigationTarget("ArrowUp", 2, 4)).toBe(1);
    expect(getProjectNavigationTarget("Home", 3, 4)).toBe(0);
    expect(getProjectNavigationTarget("End", 0, 4)).toBe(3);
    expect(getProjectNavigationTarget("Enter", 0, 4)).toBeNull();
  });

  it.each([
    { current: 0, expected: 1, scenario: "advances to the next project" },
    { current: 3, expected: 0, scenario: "wraps project 04 to project 01" },
  ])("$scenario", ({ current, expected }) => {
    expect(getNextProjectIndex(current, 4)).toBe(expected);
  });

  it("derives forward and return Signal Transfer routes from the active project", () => {
    expect(getAdaptiveSignalRoute(0, 4)).toMatchObject({
      direction: "forward",
      fromIndex: 0,
      toIndex: 1,
      wraps: false,
    });
    expect(getAdaptiveSignalRoute(3, 4)).toMatchObject({
      direction: "reverse",
      fromIndex: 3,
      toIndex: 0,
      wraps: true,
    });
  });

  it("rejects a Signal Transfer route outside the project range", () => {
    expect(() => getAdaptiveSignalRoute(4, 4)).toThrow(
      "Invalid Adaptive Signal Route index: 4",
    );
  });

  it.each([
    ["interaction or cooldown", { isInteractionPaused: true }],
    ["hidden document", { isDocumentVisible: false }],
    ["offscreen navigator", { isInViewport: false }],
    ["reduced motion", { reducedMotion: true }],
    ["explicit pause", { isUserPaused: true }],
    ["fewer than two projects", { projectCount: 1 }],
  ])("pauses automatic rotation during %s", (_scenario, override) => {
    expect(
      shouldRotateProjects({
        projectCount: 4,
        reducedMotion: false,
        isInViewport: true,
        isDocumentVisible: true,
        isInteractionPaused: false,
        isUserPaused: false,
        ...override,
      }),
    ).toBe(false);
  });

  it("runs automatic rotation when every eligibility condition passes", () => {
    expect(
      shouldRotateProjects({
        projectCount: 4,
        reducedMotion: false,
        isInViewport: true,
        isDocumentVisible: true,
        isInteractionPaused: false,
        isUserPaused: false,
      }),
    ).toBe(true);
  });

  it("runs one rotation timer and preserves remaining time across pauses", () => {
    vi.useFakeTimers();
    const onElapsed = vi.fn();
    const clock = createProjectRotationClock(onElapsed);
    const elapsedBeforePauseMs = 2_000;
    const remainingAfterPauseMs =
      PROJECT_ROTATION_INTERVAL_MS - elapsedBeforePauseMs;

    clock.resume();
    expect(vi.getTimerCount()).toBe(1);
    vi.advanceTimersByTime(elapsedBeforePauseMs);
    clock.pause();
    expect(vi.getTimerCount()).toBe(0);

    vi.advanceTimersByTime(PROJECT_ROTATION_INTERVAL_MS);
    expect(onElapsed).not.toHaveBeenCalled();
    clock.resume();
    vi.advanceTimersByTime(remainingAfterPauseMs - 1);
    expect(onElapsed).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onElapsed).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(1);

    clock.dispose();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("uses an eleven-second manual-selection cooldown", () => {
    expect(PROJECT_SELECTION_COOLDOWN_MS).toBe(11_000);
  });

  it("keeps hidden player controls untappable and focused ones visible", () => {
    const stylesheet = readSource("src/styles/portfolio/hero-promo-video.module.scss");
    expect(stylesheet).toMatch(/\.controls {[^}]*opacity: 0;[^}]*pointer-events: none;/);
    expect(stylesheet).toMatch(
      /\.controls:focus-within {[^}]*opacity: 1;[^}]*pointer-events: auto;/,
    );
  });

  it("defines the ten-part engineering case-study foundation for all selected systems", () => {
    expect(ENGINEERING_CASE_STUDY_SECTION_ORDER).toHaveLength(10);
    expect(Object.keys(ENGINEERING_CASE_STUDY_FOUNDATIONS).sort()).toEqual(
      [...SELECTED_SYSTEM_CASE_STUDY_SLUGS].sort(),
    );
    for (const slug of SELECTED_SYSTEM_CASE_STUDY_SLUGS) {
      const foundation = ENGINEERING_CASE_STUDY_FOUNDATIONS[slug];
      expect(foundation.slug).toBe(slug);
      expect(foundation.criticalDecisions.length).toBeGreaterThan(0);
      expect(
        foundation.criticalDecisions.every(
          (decision) =>
            decision.decision &&
            decision.whyNecessary &&
            decision.alternativeConsidered &&
            decision.tradeOffAccepted,
        ),
      ).toBe(true);
    }
  });

  it("implements the accessible portfolio Control Deck navigation model", () => {
    const root = readSource(
      "src/components/portfolio/navigation/portfolio-navigation.tsx",
    );
    const deck = readSource(
      "src/components/portfolio/navigation/portfolio-control-deck.tsx",
    );
    const data = readSource(
      "src/components/portfolio/navigation/navigation-data.ts",
    );

    // Semantic banner + runtime marker used by the QA/preflight harness.
    expect(root).toContain("<header");
    expect(root).toContain("data-portfolio-navigation");

    // Primary navigation is a real <nav> of real anchors exposing active state.
    expect(deck).toContain("<nav");
    expect(deck).toContain('aria-label="Primary"');
    expect(deck).toContain(
      'aria-current={activeId === link.id ? "location" : undefined}',
    );
    expect(deck).toContain("href={link.href}");

    // Contact scrolls to the contact section (the last section), wired through
    // the shared navigate handler like the other section links.
    expect(deck).toContain('sectionById("contact").href');
    expect(deck).toContain('onNavigate?.("contact")');
    expect(data).toContain("mailto:");
    expect(data).toContain("RECRUITER_PROFILE.email");

    // Verified section anchors preserved — no invented or broken anchors.
    expect(data).toContain('href: "#experience"');
    expect(data).toContain('href: "#work"');
    expect(data).toContain('href: "#contact"');
    expect(data).toContain('href: "#main-content"');
  });
});
