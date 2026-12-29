import { createElement as h } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CareerChapter } from "@/components/concept-v3-rebuild/career/career-chapter";
import { ExperienceStory } from "@/components/concept-v3-rebuild/career/experience-story";
import { OriginChapter } from "@/components/concept-v3-rebuild/origin/origin-chapter";
import {
  getCareerTrajectoryEras,
  getCareerTrajectoryIndependent,
  getCareerTrajectoryPrimary,
  getEducation,
} from "@/lib/content";
import { MotionPreferenceProvider } from "@/lib/motion-preference-context";

const primary = getCareerTrajectoryPrimary();
const independent = getCareerTrajectoryIndependent();

function story(id: string) {
  const entry = [...primary, ...independent].find((item) => item.id === id)!;
  return render(h(ExperienceStory, { entry, path: "main" }));
}

describe("Career section", () => {
  const html = render(
    h(MotionPreferenceProvider, null,
      h(CareerChapter, { eras: getCareerTrajectoryEras(), primary, independent }),
    ),
  );

  it("is one tab list with a single tab stop on the current job", () => {
    const tabs = html.match(/<button[^>]*role="tab"[^>]*>/g) ?? [];
    expect(html.match(/role="tablist"/g)).toHaveLength(1);
    expect(tabs).toHaveLength(primary.length + independent.length);
    const stops = tabs.filter((tab) => tab.includes('tabindex="0"'));
    expect(stops).toHaveLength(1);
    expect(stops[0]).toContain('id="career-node-kayanac-erp-rejoin"');
    expect(html.match(/tabindex="0"/gi)).toHaveLength(1);
  });

  it("labels the panel with the selected tab", () => {
    expect(html).toMatch(
      /id="career-story-panel" role="tabpanel" aria-labelledby="career-node-kayanac-erp-rejoin"/,
    );
  });

  it("shows highlights and stack for every job", () => {
    for (const entry of [...primary, ...independent]) {
      const markup = story(entry.id);
      expect(markup, entry.id).toContain("data-story-work");
      expect(markup, entry.id).toContain(entry.technologies[0]);
    }
  });

  it("names Smart Analyst in the Mohssilh story", () => {
    expect(story("mohssilh")).toContain("Smart Analyst");
  });

  it("keeps the 2025 Kayanac result under the earlier contract", () => {
    const markup = story("kayanac-erp-rejoin");
    expect(markup.indexOf("2,000 employees")).toBeGreaterThan(
      markup.indexOf("Mar 2025 – Jun 2025 · Contract"),
    );
  });

  it("uses the dark Kayanac mark, because the tile behind it is white", () => {
    expect(html).toContain('data-company-logo="/images/companies/kayanac.webp"');
    expect(html).not.toContain("kayanac.png");
  });
});

describe("Education section", () => {
  const html = render(h(OriginChapter, { education: getEducation() }));

  it("puts the university before the school", () => {
    expect(html.indexOf("University of Sadat City")).toBeLessThan(
      html.indexOf("Obour STEM School"),
    );
  });

  it("keeps A+ for the graduation project only", () => {
    expect(html).toContain("A with Honors");
    expect(html).not.toContain("A+ with Honors");
    expect(html).toContain("Graduation project graded A+");
  });
});
